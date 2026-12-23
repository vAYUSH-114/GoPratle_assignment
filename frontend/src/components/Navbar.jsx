import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { LogOut, Video } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getInitials } from '../utils/formatters.js';
import { Button } from './Button.jsx';

export const BrandLogo = ({ to = '/' }) => (
  <Link to={to} className="inline-flex items-center gap-2.5 focus:outline-none">
    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
      <Video className="h-5 w-5" />
    </div>
    <span className="text-lg font-bold tracking-tight text-slate-900">GP-MEET</span>
  </Link>
);

const navLinkClass = ({ isActive }) =>
  `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
    isActive
      ? 'bg-brand-50 text-brand-700'
      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
  }`;

export const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const handleLogout = async () => {
    try {
      await logout();
      toast.info('You have been logged out.');
      navigate('/login');
    } catch {
      toast.error('Failed to log out. Please try again.');
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <BrandLogo to={isAuthenticated ? '/dashboard' : '/'} />
          {isAuthenticated && (
            <div className="hidden items-center gap-1 sm:flex">
              <NavLink to="/dashboard" className={navLinkClass}>
                Dashboard
              </NavLink>
              <NavLink to="/meetings" className={navLinkClass}>
                Meetings
              </NavLink>
            </div>
          )}
        </div>

        <nav className="flex items-center gap-2 sm:gap-3">
          {isAuthenticated ? (
            <>
              <div className="flex items-center gap-2.5 rounded-full border border-slate-200 bg-slate-50 py-1 pl-1.5 pr-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-600 text-xs font-semibold text-white">
                  {getInitials(user?.name)}
                </span>
                <span className="max-w-[130px] truncate text-sm font-medium text-slate-700">
                  {user?.name}
                </span>
              </div>
              <Button variant="ghost" size="sm" onClick={handleLogout} title="Log out">
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Logout</span>
              </Button>
            </>
          ) : (
            <>
              <Link to="/login">
                <Button variant="ghost" size="sm">
                  Login
                </Button>
              </Link>
              <Link to="/register">
                <Button size="sm">Get Started</Button>
              </Link>
            </>
          )}
        </nav>
      </div>
      {isAuthenticated && (
        <div className="flex items-center gap-1 border-t border-slate-100 px-4 py-2 sm:hidden">
          <NavLink to="/dashboard" className={navLinkClass}>
            Dashboard
          </NavLink>
          <NavLink to="/meetings" className={navLinkClass}>
            Meetings
          </NavLink>
        </div>
      )}
    </header>
  );
};
