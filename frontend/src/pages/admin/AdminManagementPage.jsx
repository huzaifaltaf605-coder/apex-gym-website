import React, { useEffect, useState } from 'react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import {
  ShieldCheck,
  UserPlus,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  UserX,
  UserCheck
} from 'lucide-react';

const EMPTY_FORM = { name: '', email: '', phone: '', password: '' };

export default function AdminManagementPage() {
  const { user } = useAuth();

  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState(EMPTY_FORM);
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busyId, setBusyId] = useState(null);

  const loadAdmins = () => {
    setLoading(true);
    api
      .get('/api/admin/admins')
      .then((res) => setAdmins(res.data))
      .catch((err) => {
        setError(err.response?.data?.error || 'Could not load the admin list.');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadAdmins();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const canSubmit =
    form.name.trim() !== '' &&
    form.email.trim() !== '' &&
    form.phone.trim() !== '' &&
    form.password.length >= 8 &&
    !saving;

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);

    try {
      const res = await api.post('/api/admin/admins', {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password
      });
      setSuccess(res.data.message || 'Admin account created successfully.');
      setForm(EMPTY_FORM);
      loadAdmins();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not create the admin account.');
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (admin, action) => {
    setError('');
    setSuccess('');
    setBusyId(admin.id);

    try {
      const res = await api.patch(`/api/admin/admins/${admin.id}/${action}`);
      setSuccess(res.data.message);
      loadAdmins();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update the admin account.');
    } finally {
      setBusyId(null);
    }
  };

  const inputClass =
    'w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#ff2d78] focus:ring-2 focus:ring-[#ff2d78]/10 transition';

  return (
    <div className="space-y-7 text-slate-900 bg-white rounded-3xl border border-slate-200 p-5 sm:p-8">

      {/* Header */}
      <section className="pb-6 border-b border-slate-200">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500 mb-2">
          Owner & Front Desk
        </p>
        <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight leading-tight">
          Manage <span className="text-[#ff2d78]">Admins</span>
        </h1>
        <p className="text-sm text-slate-500 mt-2">
          Create new administrator accounts and control who has admin access.
        </p>
      </section>

      {/* Messages */}
      {success && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-emerald-700 text-sm">
          <CheckCircle2 size={19} className="shrink-0" />
          <span>{success}</span>
        </div>
      )}
      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 flex items-center gap-3 text-red-600 text-sm">
          <AlertCircle size={19} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <section className="grid grid-cols-1 xl:grid-cols-5 gap-5">

        {/* Create form */}
        <div className="xl:col-span-2 rounded-3xl border border-slate-200 bg-white p-6 sm:p-7 shadow-sm">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-12 h-12 shrink-0 rounded-2xl bg-[#ff2d78]/10 border border-[#ff2d78]/20 text-[#ff2d78] flex items-center justify-center">
              <UserPlus size={22} />
            </div>
            <div>
              <h2 className="text-lg font-black uppercase tracking-tight">New Admin</h2>
              <p className="text-xs text-slate-500 mt-1">
                A welcome email is sent to the new admin.
              </p>
            </div>
          </div>

          <form onSubmit={handleCreate} className="space-y-3.5">
            <input
              type="text"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Full name"
              className={inputClass}
            />
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="Email address"
              className={inputClass}
            />
            <input
              type="tel"
              name="phone"
              value={form.phone}
              onChange={handleChange}
              placeholder="Phone number"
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
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#ff2d78] transition"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <button
              type="submit"
              disabled={!canSubmit}
              className="w-full py-3.5 rounded-xl bg-[#ff2d78] text-white font-black text-xs uppercase tracking-wider hover:bg-black disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-300"
            >
              {saving ? 'Creating...' : 'Create admin'}
            </button>
          </form>
        </div>

        {/* Admin list */}
        <div className="xl:col-span-3 rounded-3xl border border-slate-200 bg-white p-6 sm:p-7 shadow-sm">
          <div className="flex items-center justify-between gap-3 mb-6 pb-5 border-b border-slate-200">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 shrink-0 rounded-2xl bg-[#ff2d78]/10 border border-[#ff2d78]/20 text-[#ff2d78] flex items-center justify-center">
                <ShieldCheck size={22} />
              </div>
              <div>
                <h2 className="text-lg font-black uppercase tracking-tight">All Admins</h2>
                <p className="text-xs text-slate-500 mt-1">Accounts with full admin access.</p>
              </div>
            </div>
            <span className="text-xs font-bold text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
              {admins.length} Total
            </span>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <div key={i} className="h-[76px] rounded-2xl bg-slate-100 animate-pulse" />
              ))}
            </div>
          ) : admins.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-10">No admin accounts found.</p>
          ) : (
            <div className="space-y-3">
              {admins.map((admin) => {
                const isSelf = admin.id === user?.memberId;
                const isActive = admin.status === 'Active';
                const busy = busyId === admin.id;

                return (
                  <div
                    key={admin.id}
                    className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-slate-900 truncate">
                          {admin.name}
                        </span>
                        <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#ff2d78]/10 text-[#ff2d78] border border-[#ff2d78]/20">
                          {admin.memberCode}
                        </span>
                        {isSelf && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-900 text-white">
                            You
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-1 truncate">
                        {admin.email} · {admin.phone}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`px-3 py-1 text-[11px] font-bold rounded-full border ${
                          isActive
                            ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                            : 'bg-red-50 text-red-600 border-red-200'
                        }`}
                      >
                        {admin.status}
                      </span>

                      {isActive ? (
                        <button
                          type="button"
                          disabled={busy || isSelf}
                          onClick={() => changeStatus(admin, 'deactivate')}
                          title={isSelf ? 'You cannot deactivate yourself' : 'Deactivate admin'}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-red-200 text-red-600 text-xs font-bold hover:bg-red-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
                        >
                          <UserX size={14} />
                          Deactivate
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => changeStatus(admin, 'activate')}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-200 text-emerald-600 text-xs font-bold hover:bg-emerald-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
                        >
                          <UserCheck size={14} />
                          Activate
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}