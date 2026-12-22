import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';
import {
  Dumbbell,
  Shield,
  ShieldCheck,
  User,
  ArrowRight,
  AlertCircle,
  Eye,
  EyeOff,
  Flame,
  Trophy,
  Users
} from 'lucide-react';

import bgImage from './public/login-bg.jpg';

export default function LoginPage() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [setupRequired, setSetupRequired] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  // Show the "first admin setup" link only when no admin exists yet
  useEffect(() => {
    let cancelled = false;

    api
      .get('/api/admin-setup/status')
      .then((res) => {
        if (!cancelled) setSetupRequired(!!res.data.setupRequired);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const data = await login(identifier, password);

      if (data.role === 'ROLE_ADMIN') {
        navigate('/admin/dashboard');
      } else {
        navigate('/member/home');
      }
    } catch (err) {
      setError(
        err.response?.data?.error ||
        'Invalid credentials. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const fillCredentials = (id, pass) => {
    setIdentifier(id);
    setPassword(pass);
    setError('');
  };

  const canSubmit =
    identifier.trim() !== '' &&
    password !== '' &&
    !loading;

  return (
    <div
      className="min-h-screen relative overflow-hidden bg-[#080808] bg-cover bg-center bg-no-repeat"
      style={{ backgroundImage: `url(${bgImage})` }}
    >
      {/* Dark background overlays */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/95 via-black/75 to-black/55" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30" />

      {/* Magenta ambient lighting */}
      <div className="absolute top-10 left-10 w-72 h-72 bg-fuchsia-600/10 blur-[120px] rounded-full" />
      <div className="absolute bottom-10 right-10 w-72 h-72 bg-pink-600/10 blur-[120px] rounded-full" />

      <div className="relative z-10 min-h-screen max-w-7xl mx-auto px-5 py-10 flex flex-col lg:flex-row items-center justify-center gap-12 lg:gap-20">

        {/* LEFT: Brand Section */}
        <div className="w-full lg:w-1/2 text-center lg:text-left">

          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-fuchsia-600 to-pink-400 text-white shadow-xl shadow-fuchsia-600/30 mb-6 transform -rotate-6 hover:rotate-0 transition duration-300">
            <Dumbbell size={32} />
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight text-white uppercase leading-tight">
            APEX<span className="text-fuchsia-500">GYM</span> OS
          </h1>

          <p className="mt-5 text-lg sm:text-xl text-slate-200 max-w-lg mx-auto lg:mx-0">
            Train harder. Stay consistent.{' '}
            <span className="text-fuchsia-400 font-bold">
              Never miss a session.
            </span>
          </p>

          {/* Features */}
          <div className="hidden lg:flex flex-col gap-6 mt-12 text-slate-200">

            <div className="flex items-center gap-4 group">
              <span className="w-12 h-12 rounded-xl bg-white/5 border border-white/10 backdrop-blur flex items-center justify-center text-fuchsia-400 group-hover:bg-fuchsia-500/20 group-hover:border-fuchsia-500/40 transition">
                <Users size={22} />
              </span>
              <span className="text-base">
                Memberships, attendance and payments in one place
              </span>
            </div>

            <div className="flex items-center gap-4 group">
              <span className="w-12 h-12 rounded-xl bg-white/5 border border-white/10 backdrop-blur flex items-center justify-center text-fuchsia-400 group-hover:bg-fuchsia-500/20 group-hover:border-fuchsia-500/40 transition">
                <Flame size={22} />
              </span>
              <span className="text-base">
                Track your daily gym streak with QR check-in
              </span>
            </div>

            <div className="flex items-center gap-4 group">
              <span className="w-12 h-12 rounded-xl bg-white/5 border border-white/10 backdrop-blur flex items-center justify-center text-fuchsia-400 group-hover:bg-fuchsia-500/20 group-hover:border-fuchsia-500/40 transition">
                <Trophy size={22} />
              </span>
              <span className="text-base">
                Plans, add-ons and progress, all at your fingertips
              </span>
            </div>

          </div>
        </div>

        {/* RIGHT: Login Card */}
        <div className="w-full max-w-md lg:w-[440px]">

          <div className="bg-[#101010]/85 backdrop-blur-xl border border-white/10 rounded-3xl p-7 sm:p-9 shadow-2xl shadow-black/50 hover:border-fuchsia-500/20 transition duration-300">

            <div className="text-center mb-8">

              <h2 className="text-2xl font-extrabold text-white">
                Log in to your account
              </h2>

              <p className="text-sm text-slate-400 mt-2">
                Use your email or phone number
              </p>

              <div className="w-16 h-1 bg-gradient-to-r from-fuchsia-600 to-pink-400 rounded-full mx-auto mt-5" />

            </div>

            {/* First admin setup banner (only when no admin exists) */}
            {setupRequired && (
              <Link
                to="/admin-setup"
                className="mb-5 p-3 rounded-xl bg-fuchsia-500/10 border border-fuchsia-500/30 flex items-center gap-3 text-fuchsia-300 text-sm hover:bg-fuchsia-500/20 transition"
              >
                <ShieldCheck size={18} className="shrink-0" />
                <span>
                  No admin account yet.{' '}
                  <strong className="text-white">Set up the first admin</strong>
                </span>
              </Link>
            )}

            {/* Error Message */}
            {error && (
              <div className="mb-5 p-3 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center gap-3 text-red-400 text-sm">
                <AlertCircle size={18} className="shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Login Form */}
            <form onSubmit={handleSubmit} className="space-y-4">

              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Phone number or email"
                autoComplete="username"
                className="w-full bg-[#1b1b1b] border border-white/10 rounded-xl px-5 py-4 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-fuchsia-500 focus:ring-2 focus:ring-fuchsia-500/20 transition duration-300"
              />

              <div className="relative">

                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  autoComplete="current-password"
                  className="w-full bg-[#1b1b1b] border border-white/10 rounded-xl px-5 py-4 pr-12 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-fuchsia-500 focus:ring-2 focus:ring-fuchsia-500/20 transition duration-300"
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

              <button
                type="submit"
                disabled={!canSubmit}
                className="w-full mt-3 py-4 px-5 rounded-xl bg-gradient-to-r from-fuchsia-600 to-pink-500 text-white font-extrabold text-sm uppercase tracking-widest hover:from-fuchsia-500 hover:to-pink-400 hover:shadow-lg hover:shadow-fuchsia-500/25 hover:-translate-y-0.5 focus:outline-none transition duration-300 disabled:opacity-40 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-3"
              >
                {loading ? 'Logging in...' : 'Log in'}
                {!loading && <ArrowRight size={19} />}
              </button>

            </form>

            {/* Divider */}
            <div className="flex items-center gap-3 my-7">

              <div className="flex-1 h-px bg-white/10" />

              <span className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
                One-click demo roles
              </span>

              <div className="flex-1 h-px bg-white/10" />

            </div>

            {/* Demo Login Buttons */}
            <div className="grid grid-cols-2 gap-3">

              <button
                type="button"
                onClick={() => fillCredentials('admin@gym.com', 'admin123')}
                className="p-3 rounded-xl bg-[#1b1b1b] hover:bg-fuchsia-500/10 border border-white/10 hover:border-fuchsia-500/40 text-left transition duration-300 group"
              >
                <div className="flex items-center gap-2 text-fuchsia-400 text-xs font-bold mb-2">
                  <Shield size={15} />
                  <span>Admin / Owner</span>
                </div>

                <div className="text-[11px] text-slate-400">
                  admin@gym.com
                </div>
              </button>

              <button
                type="button"
                onClick={() => fillCredentials('john@example.com', 'member123')}
                className="p-3 rounded-xl bg-[#1b1b1b] hover:bg-pink-500/10 border border-white/10 hover:border-pink-500/40 text-left transition duration-300 group"
              >
                <div className="flex items-center gap-2 text-pink-400 text-xs font-bold mb-2">
                  <User size={15} />
                  <span>Gym Member</span>
                </div>

                <div className="text-[11px] text-slate-400">
                  john@example.com
                </div>
              </button>

            </div>

            {/* Register Link */}
            <div className="mt-7 text-center text-xs text-slate-400 leading-relaxed">

              Front-desk staff walk-in?{' '}

              <Link
                to="/register-member"
                className="text-fuchsia-400 font-bold hover:text-pink-300 hover:underline transition"
              >
                Register New Member Walk-In
              </Link>

            </div>

          </div>
        </div>

      </div>
    </div>
  );
}