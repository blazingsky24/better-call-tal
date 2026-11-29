import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import CountryFlag from './CountryFlag';

export const PALETTE_THEMES = [
  {
    id: 'ivory-forest',
    name: 'Ivory',
    light: '#F5EBDD',
    mid: '#C8B69A',
    deep: '#39483C',
  },
  {
    id: 'cream-espresso',
    name: 'Cream',
    light: '#F3E6C9',
    mid: '#C99F70',
    deep: '#49352A',
  },
  {
    id: 'cloud-pine',
    name: 'Sage',
    light: '#F1F3EE',
    mid: '#C7D4C5',
    deep: '#34443D',
  },
  {
    id: 'blush-plum',
    name: 'Blush',
    light: '#F8EDEB',
    mid: '#DCC9BD',
    deep: '#49363E',
  },
  {
    id: 'ice-slate',
    name: 'Ice Blue',
    light: '#EDF2F5',
    mid: '#B9CBD7',
    deep: '#354B5C',
  },
];

const NAV_ITEMS = [
  {
    to: '/',
    end: true,
    label: 'Play',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    to: '/play-bot',
    label: 'Play Bot',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
        <rect x="4" y="6" width="16" height="12" rx="3" />
        <circle cx="9" cy="12" r="1.5" fill="currentColor" />
        <circle cx="15" cy="12" r="1.5" fill="currentColor" />
        <path strokeLinecap="round" d="M12 2v4M8 21h8" />
      </svg>
    ),
  },
  {
    to: '/grandmasters',
    label: 'Grandmasters',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 18h18M4 15l2-9 6 5 6-5 2 9H4z" />
      </svg>
    ),
  },
  {
    to: '/puzzles',
    label: 'Puzzles',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M11 4a2 2 0 114 0v1a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-1a2 2 0 100 4h1a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-1a2 2 0 10-4 0v1a1 1 0 01-1 1H7a1 1 0 01-1-1v-3a1 1 0 00-1-1H4a2 2 0 110-4h1a1 1 0 001-1V7a1 1 0 011-1h3a1 1 0 001-1V4z" />
      </svg>
    ),
  },
  {
    to: '/openings',
    label: 'Openings',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
      </svg>
    ),
  },
  {
    to: '/profile',
    label: 'Profile',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
      </svg>
    ),
  },
];

export default function Sidebar({
  activeTheme,
  onSelectTheme,
  user,
  onOpenAuth,
  onLogout,
}) {
  const [themeOpen, setThemeOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <>
      <aside
        className="w-56 shrink-0 flex flex-col justify-between select-none shadow-lg transition-colors duration-200"
        style={{ backgroundColor: activeTheme.deep, color: activeTheme.light }}
      >
        <div>
          <div
            onClick={() => navigate('/')}
            className="px-5 py-5 flex items-center gap-3 border-b cursor-pointer"
            style={{ borderColor: 'rgba(255,255,255,0.1)' }}
          >
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shadow-sm shrink-0"
              style={{ backgroundColor: activeTheme.light, color: activeTheme.deep }}
            >
              <svg className="w-6 h-6" viewBox="0 0 45 45" fill="currentColor">
                <path d="M 22,10 C 32.5,11 38.5,18 38,39 L 15,39 C 15,30 25,32.5 23,18" />
                <path d="M 24,18 C 24.38,20.91 18.45,25.37 16,27 C 13,29 13.18,31.34 11,31 C 9.958,30.06 12.41,27.96 11,28 C 10,28 11.19,29.23 10,30 C 9,30 5.997,31 6,26 C 6,24 12,14 12,14 C 12,14 13.89,12.1 14,10.5 C 13.27,9.506 13.5,8.5 13.5,7.5 C 14.5,6.5 16.5,10 16.5,10 L 18.5,10 C 18.5,10 19.28,8.008 21,7 C 22,7 22,10 22,10" />
                <rect x="9" y="37" width="27" height="3.5" rx="1.5" />
              </svg>
            </div>
            <span className="font-grotesk font-bold text-xl tracking-tight leading-none">
              Desperado
            </span>
          </div>

          <nav className="p-3 space-y-1">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                style={({ isActive }) =>
                  isActive
                    ? {
                        backgroundColor: activeTheme.light,
                        color: activeTheme.deep,
                      }
                    : {
                        color: activeTheme.light,
                      }
                }
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm transition-all ${
                    isActive
                      ? 'font-bold shadow-sm'
                      : 'font-medium opacity-85 hover:opacity-100 hover:bg-white/10'
                  }`
                }
              >
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div
          className="p-4 border-t space-y-3"
          style={{ borderColor: 'rgba(255,255,255,0.1)' }}
        >
          <button
            type="button"
            onClick={() => setThemeOpen(true)}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 transition cursor-pointer"
          >
            <span>Theme</span>
            <span className="flex items-center rounded overflow-hidden border border-white/30">
              <span className="w-3.5 h-3.5" style={{ backgroundColor: activeTheme.light }} />
              <span className="w-3.5 h-3.5" style={{ backgroundColor: activeTheme.mid }} />
              <span className="w-3.5 h-3.5" style={{ backgroundColor: activeTheme.deep }} />
            </span>
          </button>

          <div
            className="pt-3 border-t"
            style={{ borderColor: 'rgba(255,255,255,0.1)' }}
          >
            {user ? (
              <div className="flex items-center justify-between gap-2">
                <div
                  onClick={() => navigate('/profile')}
                  className="flex items-center gap-2.5 min-w-0 cursor-pointer hover:opacity-90"
                >
                  {user.avatar ? (
                    <img
                      src={user.avatar}
                      alt={user.username}
                      className="w-8 h-8 rounded-lg object-cover border border-white/30 shrink-0"
                    />
                  ) : (
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0"
                      style={{ backgroundColor: activeTheme.light, color: activeTheme.deep }}
                    >
                      {(user.username || 'U')[0].toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold block truncate">
                        {user.username}
                      </span>
                      <CountryFlag country={user.country || 'India'} className="w-4 h-3" />
                    </div>
                    <span className="text-[11px] opacity-75 block">
                      {user.rating || 1200}
                    </span>
                  </div>
                </div>
                <button
                  onClick={onLogout}
                  className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-white/15 hover:bg-white/25 transition cursor-pointer shrink-0"
                >
                  Log Out
                </button>
              </div>
            ) : (
              <button
                onClick={onOpenAuth}
                style={{
                  backgroundColor: activeTheme.light,
                  color: activeTheme.deep,
                }}
                className="w-full py-2.5 rounded-xl font-bold text-xs shadow hover:opacity-95 transition cursor-pointer"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </aside>

      {themeOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div
            className="bg-white border rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-2xl"
            style={{ borderColor: 'var(--theme-mid)', color: 'var(--theme-deep)' }}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-grotesk font-bold text-lg">Theme</h3>
              <button
                onClick={() => setThemeOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center font-bold opacity-60 hover:opacity-100 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2">
              {PALETTE_THEMES.map((t) => {
                const isSelected = activeTheme.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onSelectTheme(t)}
                    style={
                      isSelected
                        ? {
                            backgroundColor: t.deep,
                            color: t.light,
                            borderColor: t.deep,
                          }
                        : {
                            backgroundColor: t.light,
                            color: t.deep,
                            borderColor: t.mid,
                          }
                    }
                    className="w-full flex items-center justify-between px-4 py-3 rounded-xl border text-xs font-bold transition cursor-pointer"
                  >
                    <span>{t.name}</span>
                    <span className="flex items-center rounded-lg overflow-hidden border border-black/20 shadow-sm">
                      <span className="w-5 h-5" style={{ backgroundColor: t.light }} />
                      <span className="w-5 h-5" style={{ backgroundColor: t.mid }} />
                      <span className="w-5 h-5" style={{ backgroundColor: t.deep }} />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
