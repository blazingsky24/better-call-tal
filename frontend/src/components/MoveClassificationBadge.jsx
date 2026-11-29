import React from 'react';

export const CLASSIFICATION_META = {
  Brilliant: {
    label: 'Brilliant',
    bg: '#1baca6',
    border: '#148883',
    pillClass: 'bg-teal-100 text-teal-900 border-teal-300',
    textColor: 'text-teal-700',
  },
  Great: {
    label: 'Great',
    bg: '#2589bd',
    border: '#1b6a94',
    pillClass: 'bg-sky-100 text-sky-900 border-sky-300',
    textColor: 'text-sky-700',
  },
  Book: {
    label: 'Book',
    bg: '#b68861',
    border: '#8f6745',
    pillClass: 'bg-amber-100 text-amber-900 border-amber-300',
    textColor: 'text-amber-800',
  },
  Best: {
    label: 'Best',
    bg: '#81b64c',
    border: '#639134',
    pillClass: 'bg-lime-100 text-lime-900 border-lime-300',
    textColor: 'text-lime-800',
  },
  Excellent: {
    label: 'Excellent',
    bg: '#68a83c',
    border: '#4e8429',
    pillClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    textColor: 'text-emerald-700',
  },
  Good: {
    label: 'Good',
    bg: '#729460',
    border: '#577348',
    pillClass: 'bg-slate-100 text-slate-800 border-slate-300',
    textColor: 'text-slate-700',
  },
  Inaccuracy: {
    label: 'Inaccuracy',
    bg: '#f0c15c',
    border: '#cc9d38',
    pillClass: 'bg-yellow-100 text-yellow-900 border-yellow-300',
    textColor: 'text-yellow-700',
  },
  Mistake: {
    label: 'Mistake',
    bg: '#e6912c',
    border: '#bf7218',
    pillClass: 'bg-orange-100 text-orange-900 border-orange-300',
    textColor: 'text-orange-700',
  },
  Miss: {
    label: 'Miss',
    bg: '#ee534f',
    border: '#c73834',
    pillClass: 'bg-rose-100 text-rose-900 border-rose-300',
    textColor: 'text-rose-700',
  },
  Blunder: {
    label: 'Blunder',
    bg: '#ca3431',
    border: '#9e2220',
    pillClass: 'bg-red-100 text-red-900 border-red-300',
    textColor: 'text-red-700',
  },
};

function renderBadgeSvg(type) {
  switch (type) {
    case 'Book':
      return (
        <svg viewBox="0 0 24 24" className="w-[62%] h-[62%]" fill="none">
          <path
            d="M4 5.5C4 4.67 4.67 4 5.5 4H10.5C11.33 4 12 4.67 12 5.5V19C12 18.17 11.33 17.5 10.5 17.5H5.5C4.67 17.5 4 16.83 4 16V5.5Z"
            fill="#ffffff"
            stroke="#5a3e28"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M20 5.5C20 4.67 19.33 4 18.5 4H13.5C12.67 4 12 4.67 12 5.5V19C12 18.17 12.67 17.5 13.5 17.5H18.5C19.33 17.5 20 16.83 20 16V5.5Z"
            fill="#ffffff"
            stroke="#5a3e28"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'Best':
      return (
        <svg viewBox="0 0 24 24" className="w-[62%] h-[62%]" fill="#ffffff">
          <path d="M12 2.5L14.85 8.55L21.5 9.45L16.65 14.1L17.85 20.7L12 17.5L6.15 20.7L7.35 14.1L2.5 9.45L9.15 8.55L12 2.5Z" />
        </svg>
      );
    case 'Excellent':
      return (
        <svg viewBox="0 0 24 24" className="w-[60%] h-[60%]" fill="#ffffff">
          <path d="M9.5 11L13 4.5C13.8 4.5 14.6 5.1 14.8 5.9C14.9 6.3 14.9 6.7 14.8 7.1L14 10H18.5C19.6 10 20.5 10.9 20.5 12L20.3 12.9L18.7 18.4C18.4 19.3 17.6 20 16.6 20H9.5C8.7 20 8 19.3 8 18.5V12.5C8 11.7 8.7 11 9.5 11ZM4 11H6.5V20H4V11Z" />
        </svg>
      );
    case 'Good':
      return (
        <svg viewBox="0 0 24 24" className="w-[64%] h-[64%]" fill="none">
          <path
            d="M5.5 12.5L10 17L18.8 7.8"
            stroke="#ffffff"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'Miss':
      return (
        <svg viewBox="0 0 24 24" className="w-[56%] h-[56%]" fill="none">
          <path
            d="M7 7L17 17M17 7L7 17"
            stroke="#ffffff"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'Brilliant':
      return <span className="leading-none font-black tracking-tighter">!!</span>;
    case 'Great':
      return <span className="leading-none font-black">!</span>;
    case 'Inaccuracy':
      return <span className="leading-none font-black tracking-tighter">?!</span>;
    case 'Mistake':
      return <span className="leading-none font-black">?</span>;
    case 'Blunder':
      return <span className="leading-none font-black tracking-tighter">??</span>;
    default:
      return (
        <svg viewBox="0 0 24 24" className="w-[64%] h-[64%]" fill="none">
          <path
            d="M5.5 12.5L10 17L18.8 7.8"
            stroke="#ffffff"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}

export default function MoveClassificationBadge({
  classification = 'Good',
  size = 'md',
  className = '',
}) {
  const cfg = CLASSIFICATION_META[classification] || CLASSIFICATION_META.Good;

  const sizeClasses =
    size === 'board'
      ? 'w-[30%] h-[30%] min-w-[20px] min-h-[20px] max-w-[30px] max-h-[30px] text-[12px]'
      : size === 'sm'
      ? 'w-4 h-4 text-[9px]'
      : 'w-5 h-5 text-[10px]';

  return (
    <span
      title={cfg.label}
      className={`rounded-full text-white font-bold inline-flex items-center justify-center shrink-0 select-none ${sizeClasses} ${className}`}
      style={{
        backgroundColor: cfg.bg,
        boxShadow:
          size === 'board'
            ? '0 2px 5px rgba(0,0,0,0.38), inset 0 1px 1px rgba(255,255,255,0.28)'
            : '0 1px 2px rgba(0,0,0,0.2)',
        border: size === 'board' ? '1.5px solid rgba(255,255,255,0.85)' : `1px solid ${cfg.border}`,
      }}
    >
      {renderBadgeSvg(classification)}
    </span>
  );
}
