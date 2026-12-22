import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/client';
import {
  Dumbbell,
  ShieldCheck,
  Mail,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff
} from 'lucide-react';

import bgImage from './public/login-bg.jpg';

const RESEND_COOLDOWN = 60;

export default function AdminSetupPage() {
  const navigate = useNavigate();

  // checking | closed | form | otp | done
  const [step, setStep] = useState('checking');

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: ''
  });
  const [otp, setOtp] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [createdAdmin, setCreatedAdmin] = useState(null);

  // Check whether setup is still needed
  useEffect(() => {
    let cancelled = false;

    api
      .get('/api/admin-setup/status')
      .then((res) => {
        if (cancelled) return;
        setStep(res.data.setupRequired ? 'form' : 'closed');
      })
      .catch(() => {
        if (cancelled) return;
        setError('Could not reach the server. Please make sure the backend is running.');
        setStep('form');
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Resend countdown
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((c) => (c > 0 ? c - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const getError = (err, fallback) => {
    if (err.response?.status === 409) {
      setStep('closed');
    }
    return err.response?.data?.error || fallback;
  };

  const canSubmitForm =
    form.name.trim() !== '' &&
    form.email.trim() !== '' &&
    form.phone.trim() !== '' &&
    form.password !== '' &&
    form.confirmPassword !== '' &&
    !loading;

  const submitForm = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');

    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.post('/api/admin-setup/initiate', {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword
      });
      setInfo(res.data.message);
      setOtp('');
      setCooldown(RESEND_COOLDOWN);
      setStep('otp');
    } catch (err) {
      setError(getError(err, 'Could not send the verification code. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const submitOtp = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);

    try {
      const res = await api.post('/api/admin-setup/verify', {
        email: form.email.trim(),
        otp: otp.trim()
      });
      setCreatedAdmin(res.data);
      setStep('done');
    } catch (err) {
      setError(getError(err, 'Verification failed. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const resendOtp = async () => {
    if (cooldown > 0 || loading) return;
    setError('');
    setInfo('');
    setLoading(true);

    try {
      const res = await api.post('/api/admin-setup/resend-otp', {
        email: form.email.trim(),
        name: form.name.trim(),
        phone: form.phone.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword
      });
      setInfo(res.data.message);
      setOtp('');
      setCooldown(RESEND_COOLDOWN);
    } catch (err) {
      setError(getError(err, 'Could not resend the code. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    'w-full bg-[#1b1b1b] border border-white/10 rounded-xl px-5 py-4 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-fuchsia-500 focus:ring-2 focus:ring-fuchsia-500/20 transition duration-300';

  const primaryBtn =
    'w-full mt-3 py-4 px-5 rounded-xl bg-gradient-to-r from-fuchsia-600 to-pink-500 text-white font-extrabold text-sm uppercase tracking-widest hover:from-fuchsia-500 hover:to-pink-400 hover:shadow-lg hover:shadow-fuchsia-500/25 focus:outline-none transition duration-300 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-3';

  return (
    <div
      className="min-h-screen relative overflow-hidden bg-[#080808] bg-cover bg-center bg-no-repeat"
      style={{ backgroundImage: `url(${bgImage})` }}
    >
      <div className="absolute inset-0 bg-gradient-to-r from-black/95 via-black/80 to-black/60" />
      <div className="absolute top-10 left-10 w-72 h-72 bg-fuchsia-600/10 blur-[120px] rounded-full" />
      <div className="absolute bottom-10 right-10 w-72 h-72 bg-pink-600/10 blur-[120px] rounded-full" />

      <div className="relative z-10 min-h-screen flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-md">
          {/* Brand */}
          <div className="text-center mb-7">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-fuchsia-600 to-pink-400 text-white shadow-xl shadow-fuchsia-600/30 mb-4 transform -rotate-6">
              <Dumbbell size={28} />
            </div>
            <h1 className="text-3xl font-black tracking-tight text-white uppercase">
              APEX<span className="text-fuchsia-500">GYM</span> OS
            </h1>
          </div>

          <div className="bg-[#101010]/85 backdrop-blur-xl border border-white/10 rounded-3xl p-7 sm:p-9 shadow-2xl shadow-black/50">
            {/* CHECKING */}
            {step === 'checking' && (
              <p className="text-center text-sm text-slate-400 py-8">Checking setup status...</p>
            )}

            {/* CLOSED */}
            {step === 'closed' && (
              <div className="text-center py-4">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-fuchsia-400 mb-4">
                  <ShieldCheck size={26} />
                </div>
                <h2 className="text-xl font-extrabold text-white">Setup already completed</h2>
                <p className="text-sm text-slate-400 mt-2">
                  An administrator account already exists. Please log in to continue.
                </p>
                <Link
                  to="/login"
                  className="mt-6 inline-flex items-center justify-center gap-2 w-full py-4 rounded-xl bg-gradient-to-r from-fuchsia-600 to-pink-500 text-white font-extrabold text-sm uppercase tracking-widest"
                >
                  Go to login
                  <ArrowRight size={18} />
                </Link>
              </div>
            )}

            {/* FORM */}
            {step === 'form' && (
              <>
                <div className="text-center mb-7">
                  <h2 className="text-2xl font-extrabold text-white">First admin setup</h2>
                  <p className="text-sm text-slate-400 mt-2">
                    Create the owner account. We will email you a verification code.
                  </p>
                  <div className="w-16 h-1 bg-gradient-to-r from-fuchsia-600 to-pink-400 rounded-full mx-auto mt-5" />
                </div>

                {error && (
                  <div className="mb-5 p-3 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center gap-3 text-red-400 text-sm">
                    <AlertCircle size={18} className="shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={submitForm} className="space-y-4">
                  <input
                    type="text"
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Full name"
                    autoComplete="name"
                    className={inputClass}
                  />
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="Email address"
                    autoComplete="email"
                    className={inputClass}
                  />
                  <input
                    type="tel"
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="Phone number"
                    autoComplete="tel"
                    className={inputClass}
                  />

                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      value={form.password}
                      onChange={handleChange}
                      placeholder="Password (min 8 characters)"
                      autoComplete="new-password"
                      className={`${inputClass} pr-12`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-fuchsia-400 transition"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                    </button>
                  </div>

                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    value={form.confirmPassword}
                    onChange={handleChange}
                    placeholder="Confirm password"
                    autoComplete="new-password"
                    className={inputClass}
                  />

                  <button type="submit" disabled={!canSubmitForm} className={primaryBtn}>
                    {loading ? 'Sending code...' : 'Send verification code'}
                    {!loading && <ArrowRight size={19} />}
                  </button>
                </form>

                <p className="mt-6 text-center text-xs text-slate-400">
                  Already have an account?{' '}
                  <Link to="/login" className="text-fuchsia-400 font-bold hover:underline">
                    Log in
                  </Link>
                </p>
              </>
            )}

            {/* OTP */}
            {step === 'otp' && (
              <>
                <div className="text-center mb-7">
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-fuchsia-400 mb-4">
                    <Mail size={26} />
                  </div>
                  <h2 className="text-2xl font-extrabold text-white">Check your email</h2>
                  <p className="text-sm text-slate-400 mt-2">
                    We sent a 6-digit code to{' '}
                    <span className="text-white font-semibold">{form.email.trim()}</span>. It
                    expires in 10 minutes.
                  </p>
                </div>

                {info && (
                  <div className="mb-5 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-3 text-emerald-400 text-sm">
                    <CheckCircle2 size={18} className="shrink-0" />
                    <span>{info}</span>
                  </div>
                )}

                {error && (
                  <div className="mb-5 p-3 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center gap-3 text-red-400 text-sm">
                    <AlertCircle size={18} className="shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={submitOtp} className="space-y-4">
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="000000"
                    className={`${inputClass} text-center text-2xl font-black tracking-[0.5em] font-mono`}
                  />

                  <button
                    type="submit"
                    disabled={otp.length !== 6 || loading}
                    className={primaryBtn}
                  >
                    {loading ? 'Verifying...' : 'Verify and create admin'}
                    {!loading && <ArrowRight size={19} />}
                  </button>
                </form>

                <div className="mt-6 flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setInfo('');
                      setStep('form');
                    }}
                    className="inline-flex items-center gap-1.5 text-slate-400 hover:text-white transition"
                  >
                    <ArrowLeft size={14} />
                    Change details
                  </button>

                  <button
                    type="button"
                    onClick={resendOtp}
                    disabled={cooldown > 0 || loading}
                    className="font-bold text-fuchsia-400 hover:text-pink-300 disabled:text-slate-500 disabled:cursor-not-allowed transition"
                  >
                    {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
                  </button>
                </div>

                <p className="mt-4 text-center text-[11px] text-slate-500">
                  Can't see it? Check your spam folder.
                </p>
              </>
            )}

            {/* DONE */}
            {step === 'done' && (
              <div className="text-center py-4">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-4">
                  <CheckCircle2 size={28} />
                </div>
                <h2 className="text-xl font-extrabold text-white">Admin account created</h2>
                <p className="text-sm text-slate-400 mt-2">
                  Welcome, {createdAdmin?.adminName || form.name}. Your admin ID is{' '}
                  <span className="text-fuchsia-400 font-mono font-bold">
                    {createdAdmin?.adminCode || '—'}
                  </span>
                  .
                </p>
                <p className="text-xs text-slate-500 mt-2">
                  Log in with your email and the password you just set.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="mt-6 inline-flex items-center justify-center gap-2 w-full py-4 rounded-xl bg-gradient-to-r from-fuchsia-600 to-pink-500 text-white font-extrabold text-sm uppercase tracking-widest"
                >
                  Go to login
                  <ArrowRight size={18} />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}