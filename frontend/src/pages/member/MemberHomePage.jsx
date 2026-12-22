import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Link } from 'react-router-dom';
import { Html5Qrcode } from 'html5-qrcode';
import api from '../../api/client';
import {
  Flame,
  QrCode,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Camera,
  CameraOff,
  ChevronRight,
  Sparkles,
  KeyRound,
  CalendarDays,
  Clock3,
  ShieldCheck,
  Dumbbell,
  Activity
} from 'lucide-react';

const QR_READER_ID = 'member-daily-qr-reader';

const friendlyCameraError = (err) => {
  const text = String(err?.name ? `${err.name}: ${err.message}` : err);

  if (!window.isSecureContext || !navigator.mediaDevices) {
    return 'Camera sirf HTTPS ya localhost par chalta hai. Secure (https) link se kholein.';
  }
  if (/NotAllowed|Permission|denied/i.test(text)) {
    return 'Camera ki permission block hai. Browser ki site settings mein Camera ko Allow karein, phir page refresh karein.';
  }
  if (/NotFound|DevicesNotFound|no camera/i.test(text)) {
    return 'Is device mein camera nahi mila.';
  }
  if (/NotReadable|TrackStart|in use/i.test(text)) {
    return 'Camera kisi aur app ya tab mein chal raha hai. Use band karke dobara try karein.';
  }
  return `Camera start nahi hua: ${text}`;
};

export default function MemberHomePage() {
  const { user, refreshProfile } = useAuth();

  const [profile, setProfile] = useState(null);
  const [attendanceList, setAttendanceList] = useState([]);
  const [loading, setLoading] = useState(true);

  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [manualToken, setManualToken] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [checkInResult, setCheckInResult] = useState(null);
  const [checkInError, setCheckInError] = useState(null);

  const loadMemberData = () => {
    if (!user?.memberId) return;

    setLoading(true);

    Promise.all([
      api.get(`/api/members/${user.memberId}`),
      api.get(`/api/attendance/member/${user.memberId}`)
    ])
      .then(([resProfile, resAttendance]) => {
        setProfile(resProfile.data);
        setAttendanceList(resAttendance.data);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadMemberData();
  }, [user?.memberId]);

  const submitDailyQrScan = async (scannedToken) => {
    if (!scannedToken?.trim()) return;

    setSubmitting(true);
    setCheckInResult(null);
    setCheckInError(null);

    try {
      const res = await api.post('/api/attendance/scan', {
        qrToken: scannedToken.trim(),
        memberId: user.memberId
      });

      setCheckInResult(res.data);
      setManualToken('');
      refreshProfile();
      loadMemberData();
    } catch (err) {
      setCheckInError(
        err.response?.data?.error ||
        'Invalid or expired QR code. Please scan today\'s QR at the front desk.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Camera scanner (StrictMode-safe: start thori der baad hota hai,
  // aur cleanup mein scanner sahi tarah stop hota hai)
  useEffect(() => {
    if (!cameraOpen) return;

    let scanner = null;
    let started = false;
    let cancelled = false;

    const stopScanner = () => {
      if (scanner && started) {
        started = false;
        scanner
          .stop()
          .then(() => scanner.clear())
          .catch(() => {});
      }
    };

    const timer = setTimeout(() => {
      if (cancelled) return;

      if (!window.isSecureContext || !navigator.mediaDevices) {
        setCameraError(friendlyCameraError(null));
        setCameraOpen(false);
        return;
      }

      scanner = new Html5Qrcode(QR_READER_ID);

      scanner
        .start(
          { facingMode: 'environment' },
          {
            fps: 10,
            qrbox: (w, h) => {
              const size = Math.floor(Math.min(w, h) * 0.7);
              return { width: size, height: size };
            }
          },
          (decodedText) => {
            if (cancelled) return;
            cancelled = true;
            setCameraOpen(false);
            submitDailyQrScan(decodedText);
          },
          () => {}
        )
        .then(() => {
          started = true;
          if (cancelled) stopScanner();
        })
        .catch((err) => {
          if (cancelled) return;
          setCameraError(friendlyCameraError(err));
          setCameraOpen(false);
        });
    }, 150);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      stopScanner();
    };
  }, [cameraOpen]);

  const membership = profile?.membership;
  const isExpired = profile?.status === 'Expired';
  const isPaused = profile?.status === 'Paused';
  const isAccessBlocked = isExpired || isPaused;

  const getSourceLabel = (log) =>
    log.source === 'ASSISTED'
      ? `Assisted: ${log.assistedReason || 'Front Desk'}`
      : 'Daily QR Scan';

  const statusStyle = isExpired
    ? 'bg-red-50 text-red-600 border-red-200'
    : isPaused
    ? 'bg-amber-50 text-amber-600 border-amber-200'
    : 'bg-emerald-50 text-emerald-600 border-emerald-200';

  return (
    <div className="space-y-7 text-slate-900 bg-white rounded-3xl border border-slate-200 p-5 sm:p-8">

      {/* Welcome Header */}
      <section className="relative overflow-hidden pb-6 border-b border-slate-200">
        <div className="absolute -top-20 right-10 w-64 h-64 bg-[#ff2d78]/10 blur-[100px] rounded-full pointer-events-none" />

        <div className="relative flex flex-col sm:flex-row sm:items-end justify-between gap-5">
          <div>
            <div className="flex items-center gap-2 mb-3 flex-wrap">
              <span className="font-mono text-[11px] font-bold px-3 py-1 rounded-full bg-[#ff2d78]/10 text-[#ff2d78] border border-[#ff2d78]/20">
                {profile?.memberCode || user?.memberCode || 'MEMBER'}
              </span>

              <span className={`px-3 py-1 text-[11px] font-bold rounded-full border ${statusStyle}`}>
                {profile?.status || 'Active'}
              </span>
            </div>

            <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500 mb-2">
              Member Workspace
            </p>

            <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight leading-tight text-slate-900">
              Welcome Back,{' '}
              <span className="text-[#ff2d78]">
                {profile?.name || user?.name}
              </span>
            </h1>

            <p className="text-sm text-slate-500 mt-2">
              Your fitness journey, membership and daily attendance in one place.
            </p>
          </div>

          {isExpired && (
            <Link
              to="/member/renew"
              className="px-5 py-3 rounded-xl bg-[#ff2d78] text-white font-bold text-xs uppercase tracking-wider hover:bg-black hover:shadow-lg transition-colors duration-300 flex items-center justify-center gap-2"
            >
              <RefreshCw size={16} />
              Renew Membership
            </Link>
          )}
        </div>
      </section>

      {/* Membership and Streak */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* Membership Card (charcoal) */}
        <div className="lg:col-span-2 relative overflow-hidden rounded-3xl border border-black/10 bg-[#1c1e23] text-white p-6 sm:p-8 shadow-xl">

          <div className="absolute -right-16 -top-20 w-72 h-72 rounded-full bg-[#ff2d78]/15 blur-[90px] pointer-events-none" />
          <div className="absolute bottom-0 right-0 w-48 h-48 rounded-full bg-[#ff2d78]/5 blur-[70px] pointer-events-none" />

          <div className="relative flex flex-col justify-between min-h-[290px]">

            <div>
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4 mb-8">
                <div>
                  <div className="flex items-center gap-2 text-[#ff2d78] mb-2">
                    <ShieldCheck size={17} />
                    <span className="text-[11px] font-bold uppercase tracking-[0.16em]">
                      Digital Gate Pass & Tier
                    </span>
                  </div>

                  <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight">
                    {membership?.planName || 'Standard Gym Plan'}
                  </h2>
                </div>

                <div className="sm:text-right">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
                    Access Status
                  </span>

                  <span className={`inline-flex items-center gap-1.5 text-[11px] font-black uppercase px-3 py-1.5 rounded-lg ${
                    isExpired
                      ? 'bg-red-500/10 text-red-400'
                      : isPaused
                      ? 'bg-amber-500/10 text-amber-400'
                      : 'bg-emerald-500/10 text-emerald-400'
                  }`}>
                    <span className="w-1.5 h-1.5 rounded-full bg-current" />
                    {isExpired
                      ? 'Expired'
                      : isPaused
                      ? 'Membership Paused'
                      : 'Gate Authorized'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-5 rounded-2xl bg-black/30 border border-white/10 p-5">
                <div>
                  <div className="flex items-center gap-1.5 text-slate-400 mb-2">
                    <CalendarDays size={13} />
                    <span className="text-[11px]">Start Date</span>
                  </div>
                  <p className="text-sm font-bold font-mono text-white">
                    {membership?.startDate || '—'}
                  </p>
                </div>

                <div>
                  <div className="flex items-center gap-1.5 text-slate-400 mb-2">
                    <CalendarDays size={13} />
                    <span className="text-[11px]">Valid Until</span>
                  </div>
                  <p className={`text-sm font-bold font-mono ${isExpired ? 'text-red-400' : 'text-[#ff2d78]'}`}>
                    {membership?.expiryDate || '—'}
                  </p>
                </div>

                <div className="col-span-2 sm:col-span-1">
                  <div className="flex items-center gap-1.5 text-slate-400 mb-2">
                    <Clock3 size={13} />
                    <span className="text-[11px]">Days Remaining</span>
                  </div>
                  <p className="text-sm font-black text-emerald-400">
                    {profile?.daysRemaining ?? 0} Days
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-5 mt-7 border-t border-white/10">
              <span className="text-[11px] text-slate-400 font-mono">
                MEMBER ID: {profile?.memberCode || user?.memberCode || '—'}
              </span>

              <Link
                to="/member/renew"
                className="inline-flex items-center gap-1.5 text-[#ff2d78] hover:text-white font-bold text-xs transition-colors"
              >
                Renew or Upgrade Plan
                <ChevronRight size={16} />
              </Link>
            </div>
          </div>
        </div>

        {/* Workout Streak */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-7 shadow-sm hover:shadow-lg transition-shadow duration-300 flex flex-col justify-between">

          <div>
            <div className="flex justify-between items-center mb-6">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">
                  Your Progress
                </p>
                <h2 className="text-lg font-extrabold mt-1 text-slate-900">
                  Workout Streak
                </h2>
              </div>

              <div className="w-11 h-11 rounded-xl bg-[#ff2d78]/10 border border-[#ff2d78]/20 flex items-center justify-center text-[#ff2d78]">
                <Flame size={22} />
              </div>
            </div>

            <div className="flex items-end gap-3 mb-2">
              <span className="text-6xl leading-none font-black tracking-tight text-slate-900">
                {profile?.streakCount ?? 0}
              </span>
              <span className="text-sm font-bold text-[#ff2d78] uppercase pb-1">
                Day Streak
              </span>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed mt-4">
              Weekly goal:{' '}
              <strong className="text-slate-900">
                {profile?.weeklyGoal || 4} days / week
              </strong>
              . Keep showing up and stay consistent.
            </p>

            <div className="mt-6 p-4 rounded-2xl bg-[#ff2d78]/5 border border-[#ff2d78]/20">
              <div className="flex items-center gap-2 text-[#ff2d78] font-bold text-xs mb-2">
                <Sparkles size={15} />
                Fair Streak Protected
              </div>

              <p className="text-[11px] text-slate-600 leading-relaxed">
                1 rest day in between workouts does not reset your streak,
                and paused memberships freeze your record safely!
              </p>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-200 text-[11px] text-slate-500">
            Last Visited:{' '}
            <span className="text-slate-700 font-mono">
              {profile?.lastVisitDate || 'Never'}
            </span>
          </div>
        </div>
      </section>

      {/* QR Scanner and Attendance */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-5">

        {/* QR Scanner */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm hover:shadow-lg transition-shadow duration-300">

          <div className="flex items-center gap-4 mb-7">
            <div className="w-12 h-12 shrink-0 rounded-2xl bg-[#ff2d78]/10 border border-[#ff2d78]/20 text-[#ff2d78] flex items-center justify-center">
              <QrCode size={23} />
            </div>

            <div>
              <p className="text-[10px] uppercase tracking-[0.18em] font-bold text-[#ff2d78] mb-1">
                Daily Check-In
              </p>
              <h2 className="text-xl font-black uppercase tracking-tight text-slate-900">
                Scan Attendance QR
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Scan today's QR at the gym reception.
              </p>
            </div>
          </div>

          {/* Success Message */}
          {checkInResult && (
            <div className="p-4 mb-5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-3 text-emerald-700">
              <CheckCircle2 size={20} className="shrink-0 mt-0.5" />
              <div>
                <strong className="block text-sm font-bold">
                  {checkInResult.message}
                </strong>
                <span className="text-xs text-emerald-600">
                  Attendance recorded for {checkInResult.date}. Your streak is updated!
                </span>
              </div>
            </div>
          )}

          {/* Error Message */}
          {checkInError && (
            <div className="p-4 mb-5 rounded-2xl bg-red-50 border border-red-200 flex items-start gap-3 text-red-600">
              <AlertCircle size={20} className="shrink-0 mt-0.5" />
              <div>
                <strong className="block text-sm font-bold">
                  Check-In Blocked
                </strong>
                <span className="text-xs">{checkInError}</span>
              </div>
            </div>
          )}

          {/* Camera Error */}
          {cameraError && (
            <div className="p-4 mb-5 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-amber-700">
              <CameraOff size={20} className="shrink-0 mt-0.5" />
              <div>
                <strong className="block text-sm font-bold">
                  Camera Problem
                </strong>
                <span className="text-xs">{cameraError}</span>
                <span className="text-xs block mt-1">
                  Neeche "Enter QR Token Manually" se bhi check-in kar sakte hain.
                </span>
              </div>
            </div>
          )}

          {/* Camera Button */}
          <button
            type="button"
            onClick={() => {
              setCheckInError(null);
              setCameraError('');
              setCameraOpen(!cameraOpen);
            }}
            disabled={submitting || isAccessBlocked}
            className={`w-full py-4 px-5 rounded-2xl font-black text-xs uppercase tracking-wider transition duration-300 flex items-center justify-center gap-3 ${
              isAccessBlocked
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                : cameraOpen
                ? 'bg-red-50 text-red-600 border border-red-200 hover:bg-red-100'
                : 'bg-[#ff2d78] text-white hover:bg-black shadow-lg shadow-[#ff2d78]/20 hover:-translate-y-0.5'
            }`}
          >
            {isExpired ? (
              'Access Denied: Membership Expired'
            ) : isPaused ? (
              'Access Denied: Membership Paused'
            ) : cameraOpen ? (
              <>
                <CameraOff size={19} />
                Close Camera Scanner
              </>
            ) : (
              <>
                <Camera size={19} />
                Open Camera to Scan Today's QR
              </>
            )}
          </button>

          {/* Camera View */}
          {cameraOpen && (
            <div className="mt-5 p-4 rounded-2xl bg-slate-50 border border-[#ff2d78]/30">
              <div
                id={QR_READER_ID}
                className="w-full min-h-[260px] overflow-hidden rounded-xl bg-black"
              />
              <p className="text-[11px] text-slate-500 text-center mt-3">
                Point your camera at the Admin's Daily QR Code.
              </p>
            </div>
          )}

          {/* Manual Token */}
          {!isAccessBlocked && (
            <div className="mt-6 pt-6 border-t border-slate-200">
              <label className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-3">
                <KeyRound size={15} className="text-[#ff2d78]" />
                Enter QR Token Manually
              </label>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitDailyQrScan(manualToken);
                }}
                className="flex flex-col sm:flex-row gap-3"
              >
                <input
                  type="text"
                  value={manualToken}
                  onChange={(e) => setManualToken(e.target.value)}
                  placeholder="Paste today's QR token..."
                  className="min-w-0 flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3.5 text-xs font-mono text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#ff2d78] focus:ring-2 focus:ring-[#ff2d78]/10 transition"
                />

                <button
                  type="submit"
                  disabled={submitting || !manualToken.trim()}
                  className="px-6 py-3.5 rounded-xl bg-slate-900 hover:bg-[#ff2d78] disabled:opacity-40 disabled:cursor-not-allowed text-white font-extrabold text-xs uppercase transition-colors duration-300"
                >
                  {submitting ? 'Checking...' : 'Check In'}
                </button>
              </form>
            </div>
          )}

          {isAccessBlocked && (
            <p className="mt-5 text-xs text-slate-500 text-center">
              {isExpired
                ? 'Renew your membership to restore attendance access.'
                : 'Your membership is paused. QR check-in is currently unavailable.'}
            </p>
          )}
        </div>

        {/* Attendance History */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm hover:shadow-lg transition-shadow duration-300">

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-5 border-b border-slate-200">
            <div>
              <p className="text-[10px] uppercase tracking-[0.18em] font-bold text-[#ff2d78] mb-1">
                Your Records
              </p>
              <h2 className="text-xl font-black uppercase tracking-tight text-slate-900">
                Attendance Log
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Your verified gym visits and check-ins.
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs font-bold text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
              <Activity size={15} className="text-[#ff2d78]" />
              {attendanceList.length} Visits
            </div>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-[76px] rounded-2xl bg-slate-100 animate-pulse"
                />
              ))}
            </div>
          ) : attendanceList.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center py-14">
              <div className="w-14 h-14 rounded-2xl bg-[#ff2d78]/10 border border-[#ff2d78]/20 flex items-center justify-center text-[#ff2d78] mb-4">
                <Dumbbell size={25} />
              </div>
              <h3 className="text-sm font-bold text-slate-900">
                No Visits Yet
              </h3>
              <p className="text-xs text-slate-500 mt-2 max-w-xs leading-relaxed">
                Your attendance records will appear here after your first successful QR check-in.
              </p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[440px] overflow-y-auto pr-1">
              {attendanceList.map((log) => (
                <div
                  key={log.id}
                  className="group p-4 rounded-2xl bg-slate-50 border border-slate-100 hover:border-[#ff2d78]/30 hover:bg-white hover:shadow-md flex items-center justify-between gap-3 transition duration-200"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 shrink-0 rounded-xl bg-[#ff2d78]/10 text-[#ff2d78] border border-[#ff2d78]/20 flex items-center justify-center">
                      <CheckCircle2 size={19} />
                    </div>

                    <div className="min-w-0">
                      <span className="font-bold text-slate-900 text-sm block truncate">
                        Gym Floor Workout
                      </span>
                      <span className="text-[11px] text-slate-500 block mt-1 truncate">
                        {getSourceLabel(log)}
                      </span>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="font-mono text-xs text-slate-800 font-bold">
                      {new Date(log.checkInTime).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </div>
                    <div className="text-[10px] text-slate-500 mt-1">
                      {log.checkInDate}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {!loading && attendanceList.length > 0 && (
            <div className="mt-5 pt-4 border-t border-slate-200 flex items-center gap-2 text-[11px] text-slate-500">
              <ShieldCheck size={14} className="text-emerald-500" />
              Attendance records are verified by the gym system.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}