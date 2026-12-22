import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Utensils, Camera, Flame, RotateCcw, BookOpen, Check } from 'lucide-react';
import api from '../api/client';

const MAX_SIDE = 1024;

const pad = (n) => String(n).padStart(2, '0');
const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const defaultMealType = () => {
  const h = new Date().getHours();
  if (h < 11) return 'BREAKFAST';
  if (h < 16) return 'LUNCH';
  if (h < 19) return 'SNACK';
  if (h < 23) return 'DINNER';
  return 'SNACK';
};

// Shrinks a phone photo to a JPEG of at most 1024px on the long side.
async function shrinkImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('decode'));
      el.src = url;
    });
    const scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
    if (!blob) throw new Error('encode');
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function CalorieScannerPage() {
  const inputRef = useRef(null);
  const [photo, setPhoto] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const [mealType, setMealType] = useState(defaultMealType());
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState('');

  const clearPreview = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  };

  const handleFileChange = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file (JPG, PNG or WEBP).');
      return;
    }
    clearPreview();
    setPhoto(file);
    setPreviewUrl(URL.createObjectURL(file));
    setResult(null);
    setError('');
    setSaved(false);
    setSaveError('');
  };

  const handleScan = async () => {
    if (!photo) {
      setError('Pehle khane ki photo select karein.');
      return;
    }
    setLoading(true);
    setError('');
    setResult(null);
    setSaved(false);
    setSaveError('');
    setMealType(defaultMealType());
    try {
      const blob = await shrinkImage(photo);
      const form = new FormData();
      form.append('image', blob, 'food.jpg');
      const res = await api.post('/api/calories/estimate', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 90000,
      });
      setResult(res.data);
    } catch (err) {
      if (err.message === 'decode' || err.message === 'encode') {
        setError('Ye photo khul nahi saki. Please JPG ya PNG photo try karein.');
      } else {
        setError(err.response?.data?.message || 'Scan nahi ho saka. Thori der baad dobara try karein.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSaveToDiary = async () => {
    if (!result || !result.foodDetected) return;
    setSaving(true);
    setSaveError('');
    try {
      await api.post('/api/food-diary/entries', {
        logDate: todayStr(),
        mealType,
        dishName: result.dishName,
        portion: result.portion,
        calories: result.calories,
        proteinGrams: result.proteinGrams,
        carbsGrams: result.carbsGrams,
        fatGrams: result.fatGrams,
      });
      setSaved(true);
    } catch (err) {
      setSaveError(err.response?.data?.message || 'Diary mein save nahi ho saka. Dobara try karein.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    clearPreview();
    setPhoto(null);
    setPreviewUrl('');
    setResult(null);
    setError('');
    setSaved(false);
    setSaveError('');
    if (inputRef.current) inputRef.current.value = '';
  };

  const macroTile = (label, value) => (
    <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-center">
      <div className="text-lg font-extrabold text-white">{value ?? '-'}{value != null && <span className="text-xs text-slate-400 ml-0.5">g</span>}</div>
      <div className="text-[11px] text-slate-400 mt-0.5">{label}</div>
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="w-11 h-11 rounded-xl bg-yellow-500/10 border border-yellow-500/30 flex items-center justify-center text-yellow-400">
          <Utensils size={22} />
        </div>
        <div>
          <h1 className="text-xl font-bold text-white">Calorie Scanner</h1>
          <p className="text-xs text-slate-400">Khane ki photo upload karein aur andazan calories jaanein.</p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Upload */}
        <div className="p-5 rounded-2xl bg-[#0d121c] border border-slate-800 space-y-4">
          <label
            htmlFor="food-photo"
            className="block cursor-pointer rounded-xl border-2 border-dashed border-slate-700 hover:border-yellow-500 transition overflow-hidden"
          >
            {previewUrl ? (
              <img src={previewUrl} alt="Food preview" className="w-full h-64 object-cover" />
            ) : (
              <div className="h-64 flex flex-col items-center justify-center text-slate-500 text-sm text-center px-4">
                <Camera size={36} className="mb-3 opacity-50" />
                Photo lene ya chunne ke liye yahan dabayein
                <span className="text-[11px] mt-1 text-slate-600">JPG, PNG ya WEBP</span>
              </div>
            )}
          </label>
          <input
            ref={inputRef}
            id="food-photo"
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />

          {error && (
            <div className="px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-400">
              {error}
            </div>
          )}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={handleScan}
              disabled={loading || !photo}
              className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-yellow-500 text-black text-sm font-bold hover:bg-yellow-400 transition shadow-lg shadow-yellow-500/10 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Flame size={16} />
              {loading ? 'Scanning...' : 'Estimate Calories'}
            </button>
            <button
              type="button"
              onClick={handleReset}
              disabled={loading}
              className="px-4 py-3 rounded-xl bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition disabled:opacity-50"
              title="Reset"
            >
              <RotateCcw size={16} />
            </button>
          </div>
        </div>

        {/* Result */}
        <div className="p-5 rounded-2xl bg-[#0d121c] border border-slate-800 flex flex-col justify-center">
          {loading ? (
            <div className="text-center text-slate-400 text-sm py-10">
              <div className="mx-auto mb-3 h-8 w-8 rounded-full border-2 border-slate-700 border-t-yellow-400 animate-spin" />
              Khana pehchana ja raha hai...
            </div>
          ) : !result ? (
            <div className="text-center text-slate-500 text-sm py-10">
              <Utensils size={36} className="mx-auto mb-3 opacity-40" />
              Photo select karke <span className="text-yellow-400 font-semibold">Estimate Calories</span> dabayein.
            </div>
          ) : !result.foodDetected ? (
            <div className="text-center text-sm py-10">
              <div className="text-yellow-400 font-bold mb-1">Photo mein khana nahi mila</div>
              <p className="text-slate-400 text-xs">{result.notes || 'Please khane ki saaf photo upload karein.'}</p>
            </div>
          ) : (
            <div>
              <div className="text-center mb-5">
                <div className="text-sm font-semibold text-white">{result.dishName}</div>
                {result.portion && <div className="text-[11px] text-slate-500 mt-0.5">{result.portion}</div>}
                <div className="mt-3 text-5xl font-extrabold text-yellow-400">{result.calories}</div>
                <div className="text-xs text-slate-400">kcal (andazan)</div>
                {result.caloriesMin != null && result.caloriesMax != null && (
                  <div className="mt-1 text-[11px] text-slate-500">
                    Range: {result.caloriesMin} - {result.caloriesMax} kcal
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-3 mb-4">
                {macroTile('Protein', result.proteinGrams)}
                {macroTile('Carbs', result.carbsGrams)}
                {macroTile('Fat', result.fatGrams)}
              </div>

              {result.items && result.items.length > 0 && (
                <div className="mb-3 rounded-xl bg-slate-900/80 border border-slate-800 divide-y divide-slate-800">
                  {result.items.map((item, i) => (
                    <div key={i} className="flex items-center justify-between px-3 py-2 text-xs">
                      <span className="text-slate-300">{item.name}</span>
                      <span className="font-bold text-slate-200">{item.calories} kcal</span>
                    </div>
                  ))}
                </div>
              )}

              {result.notes && (
                <div className="mb-4 p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-xs text-slate-300 leading-relaxed">
                  {result.notes}
                </div>
              )}

              {/* Save to Food Diary */}
              <div className="pt-3 border-t border-slate-800">
                {saved ? (
                  <div className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-400">
                    <span className="flex items-center gap-2 font-semibold">
                      <Check size={14} />
                      Food Diary mein save ho gaya
                    </span>
                    <Link to="/food-diary" className="font-bold underline">
                      Diary dekhein
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <select
                        value={mealType}
                        onChange={(e) => setMealType(e.target.value)}
                        className="px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-yellow-500"
                      >
                        <option value="BREAKFAST">Breakfast</option>
                        <option value="LUNCH">Lunch</option>
                        <option value="DINNER">Dinner</option>
                        <option value="SNACK">Snack</option>
                      </select>
                      <button
                        type="button"
                        onClick={handleSaveToDiary}
                        disabled={saving}
                        className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-800 text-slate-100 text-xs font-bold hover:bg-slate-700 transition disabled:opacity-50"
                      >
                        <BookOpen size={14} />
                        {saving ? 'Saving...' : 'Save to Food Diary'}
                      </button>
                    </div>
                    {saveError && (
                      <div className="px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/30 text-[11px] text-red-400">
                        {saveError}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <p className="text-[11px] text-slate-500 mt-4">
        Note: Ye sirf photo se lagaya gaya andaza hai. Asal calories portion size aur banane ke tareeqe par depend karti hain. Diet plan ke liye apne trainer se baat karein.
      </p>
    </div>
  );
}