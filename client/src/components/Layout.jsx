import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import {
  IconActivity,
  IconAlert,
  IconDashboard,
  IconServer,
  IconShield,
  IconUsers
} from './Icons';

function getInitials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || 'U';
}

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { to: '/', label: 'Dashboard', end: true, Icon: IconDashboard },
    { to: '/services', label: 'Services', Icon: IconServer },
    { to: '/incidents', label: 'Incidents', Icon: IconAlert },
    ...(user?.role === 'admin' ? [{ to: '/admin', label: 'Admin Console', Icon: IconUsers }] : [])
  ];

  const desktopLinkClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
      isActive
        ? 'bg-indigo-600/20 text-indigo-300 ring-1 ring-inset ring-indigo-500/40'
        : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
    }`;

  const mobileLinkClass = ({ isActive }) =>
    `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
    }`;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-slate-800 lg:bg-slate-950 lg:text-white">
        <div className="flex h-16 items-center gap-3 border-b border-slate-800/80 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm">
            <IconShield className="h-5 w-5" />
          </div>
          <div>
            <div className="text-base font-bold tracking-tight text-white">OpsPilot</div>
            <div className="text-[11px] font-medium text-slate-400">Reliability Platform</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-5">
          <div className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Operations
          </div>
          {navItems.map((item) => {
            const NavIcon = item.Icon;
            return (
              <NavLink key={item.to} to={item.to} end={item.end} className={desktopLinkClass}>
                <NavIcon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-slate-800/80 p-4 space-y-3">
          <div className="flex items-center justify-between rounded-lg bg-slate-900/90 px-3 py-2 text-xs">
            <span className="flex items-center gap-2 text-slate-300">
              <IconActivity className="h-3.5 w-3.5 text-emerald-400" />
              Live Sync
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-400">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              10s
            </span>
          </div>

          <div className="flex items-center gap-3 rounded-lg bg-slate-900/60 p-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
              {getInitials(user?.name)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-white">{user?.name}</div>
              <div className="inline-block rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
                {user?.role}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-white"
          >
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Topbar */}
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950 text-white lg:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <NavLink to="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600">
              <IconShield className="h-4 w-4 text-white" />
            </div>
            <span className="text-base font-bold tracking-tight">OpsPilot</span>
          </NavLink>

          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-2 py-0.5 text-[11px] font-medium text-emerald-400">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              10s
            </span>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-sm text-slate-200"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? '✕' : '☰'}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-slate-800 px-4 py-3">
            <nav className="flex flex-col gap-1">
              {navItems.map((item) => {
                const NavIcon = item.Icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileMenuOpen(false)}
                    className={mobileLinkClass}
                  >
                    <NavIcon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
            <div className="mt-3 flex items-center justify-between border-t border-slate-800 pt-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-white">{user?.name}</span>
                <span className="rounded bg-slate-800 px-1.5 py-0.5 uppercase text-indigo-300">
                  {user?.role}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg border border-slate-700 px-3 py-1 text-slate-200"
              >
                Sign out
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <div className="flex-1 lg:pl-64">
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
