import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Dumbbell, LogOut, Shield, User, Menu, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Navbar({ onToggleSidebar, isSidebarOpen }) {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    // Go to the landing page first, then clear the session, so that
    // ProtectedRoute does not redirect to /login in between.
    navigate('/', { replace: true });
    logout();
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-[#14161b]/95 backdrop-blur-md border-b border-white/10 px-4 lg:px-8 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          className="p-2 text-slate-300 hover:text-white rounded-lg lg:hidden hover:bg-white/10 transition"
        >
          {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
        </button>

        <div
          className="flex items-center gap-2.5 cursor-pointer"
          onClick={() => navigate(isAdmin ? '/admin/dashboard' : '/member/home')}
        >
          <div className="w-9 h-9 rounded-xl bg-[#ff2d78] flex items-center justify-center text-white shadow-lg shadow-[#ff2d78]/30 font-black">
            <Dumbbell size={20} className="transform -rotate-45" />
          </div>
          <div>
            <span className="text-xl font-extrabold tracking-tight uppercase text-white">
              APEX<span className="text-[#ff2d78] font-black ml-1">GYM</span>
            </span>
            <span className="hidden sm:inline-block ml-2 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-[#ff2d78]/10 text-[#ff2d78] border border-[#ff2d78]/30 rounded">
              Retention OS
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-medium">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span>WhatsApp Cloud API Active</span>
        </div>

        {user && (
          <div className="flex items-center gap-3 pl-3 border-l border-white/10">
            <div className="hidden sm:flex flex-col text-right">
              <span className="text-xs font-semibold text-white leading-tight">{user.name}</span>
              <span className="text-[11px] font-mono text-slate-400">
                {isAdmin ? (
                  <span className="text-[#ff2d78] font-bold">STAFF / ADMIN</span>
                ) : (
                  user.memberCode || 'MEMBER'
                )}
              </span>
            </div>

            <div
              onClick={() => navigate('/edit-profile')}
              className="w-8 h-8 rounded-lg bg-white/5 border border-white/15 flex items-center justify-center text-[#ff2d78] cursor-pointer hover:border-[#ff2d78] hover:bg-[#ff2d78]/10 transition"
              title="Edit Profile"
            >
              {isAdmin ? <Shield size={16} /> : <User size={16} />}
            </div>

            <button
              onClick={handleLogout}
              title="Logout"
              className="p-2 text-slate-300 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition"
            >
              <LogOut size={18} />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}