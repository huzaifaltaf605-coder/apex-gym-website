import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Trash2, Target, Camera } from 'lucide-react';
import api from '../api/client';

const pad = (n) => String(n).padStart(2, '0');
const toDateStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayStr = () => toDateStr(new Date());

const parseDate = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const shortDay = (s) => parseDate(s).toLocaleDateString(undefined, { weekday: 'short' });
const prettyDate = (s) =>
  parseDate(s).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' });

const MEAL_LABELS = {
  BREAKFAST: 'Breakfast',
  LUNCH: 'Lunch',
  DINNER: 'Dinner',
  SNACK: 'Snack',
};

export default function FoodDiaryPage() {
  const [date, setDate] = useState(todayStr());
  const [day, setDay] = useState(null);
  const [week, setWeek] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [goalInput, setGoalInput] = useState('');
  const [savingGoal, setSavingGoal] = useState(false);
  const [goalMsg, setGoalMsg] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dayRes, weekRes] = await Promise.all([
        api.get('/api/food-diary/day', { params: { date } }),
        api.get('/api/food-diary/week', { params: { endDate: todayStr() } }),
      ]);
      setDay(dayRes.data);
      setWeek(weekRes.data);
      setGoalInput(String(dayRes.data.dailyGoal));
    } catch (err) {
      setError(err.response?.data?.message || 'Food Diary load nahi ho saki. Thori der baad dobara try karein.');
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async (id) => {
    try {
      await api.delete(`/api/food-diary/entries/${id}`);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Entry delete nahi ho saki.');
    }
  };

  const handleSaveGoal = async () => {
    const value = Number(goalInput);
    if (!value || value < 800 || value > 6000) {
      setGoalMsg('Goal 800 se 6000 kcal ke beech hona chahiye.');
      return;
    }
    setSavingGoal(true);
    setGoalMsg('');
    try {
      await api.put('/api/food-diary/goal', { dailyGoal: value });
      setGoalMsg('Goal save ho gaya.');
      load();
    } catch (err) {
      setGoalMsg(err.response?.data?.message || 'Goal save nahi ho saka.');
    } finally {
      setSavingGoal(false);
    }
  };

  const goal = day?.dailyGoal || 2000;
  const total = day?.totalCalories || 0;
  const pct = Math.min(100, Math.round((total / goal) * 100));
  const over = total > goal;
  const remaining = goal - total;

  const weekDays = week?.days || [];
  const chartMax = Math.max(goal, ...weekDays.map((d) => d.totalCalories), 1);

  const inputClass =
    'w-28 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm focus:outline-none focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500 transition';

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-yellow-500/10 border border-yellow-500/30 flex items-center justify-center text-yellow-500">
            <BookOpen size={22} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Food Diary</h1>
            <p className="text-xs text-slate-600">Apne roz ke khane aur calories ka hisaab.</p>
          </div>
        </div>
        <Link
          to="/calorie-scanner"
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-yellow-500 text-black text-xs font-bold hover:bg-yellow-400 transition"
        >
          <Camera size={14} />
          Naya khana scan karein
        </Link>
      </div>

      {error && (
        <div className="mb-4 px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-600">
          {error}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {/* Day summary */}
        <div className="p-5 rounded-2xl bg-[#0d121c] border border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <div className="text-sm font-semibold text-white">{prettyDate(date)}</div>
            <input
              type="date"
              value={date}
              max={todayStr()}
              onChange={(e) => e.target.value && setDate(e.target.value)}
              className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-300 focus:outline-none focus:border-yellow-500"
            />
          </div>

          <div className="text-center mb-3">
            <div className={`text-4xl font-extrabold ${over ? 'text-red-400' : 'text-yellow-400'}`}>
              {total.toLocaleString()}
              <span className="text-lg text-slate-500 font-bold"> / {goal.toLocaleString()}</span>
            </div>
            <div className="text-xs text-slate-400 mt-1">kcal</div>
          </div>

          <div className="h-3 rounded-full bg-slate-800 overflow-hidden mb-2">
            <div
              className={`h-full rounded-full transition-all ${over ? 'bg-red-400' : 'bg-yellow-400'}`}
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="text-center text-[11px] text-slate-400 mb-4">
            {over
              ? `Goal se ${Math.abs(remaining).toLocaleString()} kcal zyada`
              : `${remaining.toLocaleString()} kcal baqi`}
          </div>

          <div className="grid grid-cols-3 gap-3 mb-4">
            {[
              ['Protein', day?.totalProtein],
              ['Carbs', day?.totalCarbs],
              ['Fat', day?.totalFat],
            ].map(([label, value]) => (
              <div key={label} className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 text-center">
                <div className="text-base font-extrabold text-white">
                  {value ?? 0}
                  <span className="text-[10px] text-slate-400 ml-0.5">g</span>
                </div>
                <div className="text-[11px] text-slate-400">{label}</div>
              </div>
            ))}
          </div>

          {/* Goal */}
          <div className="pt-3 border-t border-slate-800">
            <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-400 mb-2">
              <Target size={13} />
              Daily goal (kcal)
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="800"
                max="6000"
                value={goalInput}
                onChange={(e) => setGoalInput(e.target.value)}
                className={inputClass}
              />
              <button
                type="button"
                onClick={handleSaveGoal}
                disabled={savingGoal}
                className="px-3 py-2 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold hover:bg-slate-700 transition disabled:opacity-50"
              >
                {savingGoal ? 'Saving...' : 'Save goal'}
              </button>
            </div>
            {goalMsg && <div className="mt-2 text-[11px] text-slate-400">{goalMsg}</div>}
          </div>
        </div>

        {/* Week chart */}
        <div className="p-5 rounded-2xl bg-[#0d121c] border border-slate-800">
          <div className="text-sm font-semibold text-white mb-1">Pichle 7 din</div>
          <div className="text-[11px] text-slate-500 mb-4">Kisi din par dabayein to uska diary khul jayega.</div>

          <div className="relative h-40">
            {/* goal line */}
            <div
              className="absolute left-0 right-0 border-t border-dashed border-emerald-400/60"
              style={{ bottom: `${(goal / chartMax) * 100}%` }}
            >
              <span className="absolute -top-4 right-0 text-[10px] text-emerald-400">Goal</span>
            </div>

            <div className="absolute inset-0 flex items-end justify-between gap-2">
              {weekDays.map((d) => {
                const h = Math.round((d.totalCalories / chartMax) * 100);
                const selected = d.date === date;
                return (
                  <button
                    key={d.date}
                    type="button"
                    onClick={() => setDate(d.date)}
                    className="flex-1 h-full flex flex-col items-center justify-end group"
                    title={`${d.totalCalories} kcal`}
                  >
                    <div
                      className={`w-full rounded-t-md transition-all ${
                        d.totalCalories > goal ? 'bg-red-400' : 'bg-yellow-400'
                      } ${selected ? 'opacity-100' : 'opacity-60 group-hover:opacity-90'}`}
                      style={{ height: `${Math.max(h, d.totalCalories > 0 ? 3 : 0)}%` }}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-between gap-2 mt-2">
            {weekDays.map((d) => (
              <div
                key={d.date}
                className={`flex-1 text-center text-[10px] ${
                  d.date === date ? 'text-yellow-400 font-bold' : 'text-slate-500'
                }`}
              >
                {shortDay(d.date)}
                <div className="text-[9px] text-slate-600">{d.totalCalories}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Entries */}
      <div className="mt-6 p-5 rounded-2xl bg-[#0d121c] border border-slate-800">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-3">
          Is din ka khana
        </div>

        {loading ? (
          <div className="py-6 text-center text-sm text-slate-500">Loading...</div>
        ) : !day || day.entries.length === 0 ? (
          <div className="py-6 text-center text-sm text-slate-500">
            Is din koi khana save nahi hua.{' '}
            <Link to="/calorie-scanner" className="text-yellow-400 font-semibold">
              Calorie Scanner kholein
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-800">
            {day.entries.map((entry) => (
              <div key={entry.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-yellow-500/10 text-yellow-400 border border-yellow-500/30">
                      {MEAL_LABELS[entry.mealType] || entry.mealType}
                    </span>
                    <span className="text-sm text-white truncate">{entry.dishName}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {entry.portion ? `${entry.portion} · ` : ''}
                    {entry.createdAt
                      ? new Date(entry.createdAt).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
                      : ''}
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-sm font-bold text-slate-200">{entry.calories} kcal</span>
                  <button
                    type="button"
                    onClick={() => handleDelete(entry.id)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition"
                    title="Delete"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}