import React from 'react';

export const COUNTRY_OPTIONS = [
  { value: 'India', label: 'India' },
  { value: 'International', label: 'International' },
  { value: 'United States', label: 'United States' },
  { value: 'United Kingdom', label: 'United Kingdom' },
  { value: 'Norway', label: 'Norway' },
  { value: 'Canada', label: 'Canada' },
  { value: 'Germany', label: 'Germany' },
  { value: 'France', label: 'France' },
  { value: 'Spain', label: 'Spain' },
  { value: 'Brazil', label: 'Brazil' },
  { value: 'Australia', label: 'Australia' },
  { value: 'Japan', label: 'Japan' },
];

export function normalizeCountryName(raw) {
  if (!raw) return 'India';
  const s = String(raw).toLowerCase();
  if (s.includes('india')) return 'India';
  if (s.includes('united states') || s.includes('usa')) return 'United States';
  if (s.includes('united kingdom') || s.includes('uk')) return 'United Kingdom';
  if (s.includes('norway')) return 'Norway';
  if (s.includes('canada')) return 'Canada';
  if (s.includes('germany')) return 'Germany';
  if (s.includes('france')) return 'France';
  if (s.includes('spain')) return 'Spain';
  if (s.includes('brazil')) return 'Brazil';
  if (s.includes('australia')) return 'Australia';
  if (s.includes('japan')) return 'Japan';
  if (s.includes('international')) return 'International';
  return 'India';
}

export default function CountryFlag({ country = 'India', className = 'w-5 h-3.5' }) {
  const name = normalizeCountryName(country);

  if (name === 'India') {
    return (
      <svg viewBox="0 0 24 16" className={`${className} inline-block rounded-[2px] shadow-sm shrink-0`} title="India">
        <rect width="24" height="5.33" y="0" fill="#FF9933" />
        <rect width="24" height="5.33" y="5.33" fill="#FFFFFF" />
        <rect width="24" height="5.34" y="10.66" fill="#138808" />
        <circle cx="12" cy="8" r="2.1" fill="none" stroke="#000080" strokeWidth="0.6" />
        <circle cx="12" cy="8" r="0.5" fill="#000080" />
      </svg>
    );
  }

  if (name === 'United States') {
    return (
      <svg viewBox="0 0 24 16" className={`${className} inline-block rounded-[2px] shadow-sm shrink-0`} title="United States">
        <rect width="24" height="16" fill="#B22234" />
        <rect width="24" height="2.2" y="2.2" fill="#FFFFFF" />
        <rect width="24" height="2.2" y="6.6" fill="#FFFFFF" />
        <rect width="24" height="2.2" y="11" fill="#FFFFFF" />
        <rect width="10.5" height="8.8" fill="#3C3B6E" />
        <circle cx="3" cy="2.5" r="0.7" fill="#FFF" />
        <circle cx="5.5" cy="2.5" r="0.7" fill="#FFF" />
        <circle cx="8" cy="2.5" r="0.7" fill="#FFF" />
        <circle cx="4.2" cy="4.5" r="0.7" fill="#FFF" />
        <circle cx="6.8" cy="4.5" r="0.7" fill="#FFF" />
        <circle cx="3" cy="6.5" r="0.7" fill="#FFF" />
        <circle cx="5.5" cy="6.5" r="0.7" fill="#FFF" />
        <circle cx="8" cy="6.5" r="0.7" fill="#FFF" />
      </svg>
    );
  }

  if (name === 'United Kingdom') {
    return (
      <svg viewBox="0 0 24 16" className={`${className} inline-block rounded-[2px] shadow-sm shrink-0`} title="United Kingdom">
        <rect width="24" height="16" fill="#012169" />
        <path d="M0,0 L24,16 M24,0 L0,16" stroke="#FFFFFF" strokeWidth="2.6" />
        <path d="M0,0 L24,16 M24,0 L0,16" stroke="#C8102E" strokeWidth="1.2" />
        <path d="M12,0 V16 M0,8 H24" stroke="#FFFFFF" strokeWidth="4.2" />
        <path d="M12,0 V16 M0,8 H24" stroke="#C8102E" strokeWidth="2.4" />
      </svg>
    );
  }

  if (name === 'Norway') {
    return (
      <svg viewBox="0 0 24 16" className={`${className} inline-block rounded-[2px] shadow-sm shrink-0`} title="Norway">
        <rect width="24" height="16" fill="#BA0C2F" />
        <rect x="6" y="0" width="4" height="16" fill="#FFFFFF" />
        <rect x="0" y="6" width="24" height="4" fill="#FFFFFF" />
        <rect x="7" y="0" width="2" height="16" fill="#00205B" />
        <rect x="0" y="7" width="24" height="2" fill="#00205B" />
      </svg>
    );
  }

  if (name === 'Canada') {
    return (
      <svg viewBox="0 0 24 16" className={`${className} inline-block rounded-[2px] shadow-sm shrink-0`} title="Canada">
        <rect width="6" height="16" x="0" fill="#FF0000" />
        <rect width="12" height="16" x="6" fill="#FFFFFF" />
        <rect width="6" height="16" x="18" fill="#FF0000" />
        <polygon points="12,3.5 13.5,6.5 16,6 14,9 15,11 12,10.2 12,13 12,10.2 9,11 10,9 8,6 10.5,6.5" fill="#FF0000" />
      </svg>
    );
  }

  if (name === 'Germany') {
    return (
      <svg viewBox="0 0 24 16" className={`${className} inline-block rounded-[2px] shadow-sm shrink-0`} title="Germany">
        <rect width="24" height="5.33" y="0" fill="#000000" />
        <rect width="24" height="5.33" y="5.33" fill="#DD0000" />
        <rect width="24" height="5.34" y="10.66" fill="#FFCE00" />
      </svg>
    );
  }

  if (name === 'France') {
    return (
      <svg viewBox="0 0 24 16" className={`${className} inline-block rounded-[2px] shadow-sm shrink-0`} title="France">
        <rect width="8" height="16" x="0" fill="#002395" />
        <rect width="8" height="16" x="8" fill="#FFFFFF" />
        <rect width="8" height="16" x="16" fill="#ED2939" />
      </svg>
    );
  }

  if (name === 'Spain') {
    return (
      <svg viewBox="0 0 24 16" className={`${className} inline-block rounded-[2px] shadow-sm shrink-0`} title="Spain">
        <rect width="24" height="4" y="0" fill="#AA151B" />
        <rect width="24" height="8" y="4" fill="#F1BF00" />
        <rect width="24" height="4" y="12" fill="#AA151B" />
      </svg>
    );
  }

  if (name === 'Brazil') {
    return (
      <svg viewBox="0 0 24 16" className={`${className} inline-block rounded-[2px] shadow-sm shrink-0`} title="Brazil">
        <rect width="24" height="16" fill="#009C3B" />
        <polygon points="12,2 21,8 12,14 3,8" fill="#FFDF00" />
        <circle cx="12" cy="8" r="3" fill="#002776" />
      </svg>
    );
  }

  if (name === 'Australia') {
    return (
      <svg viewBox="0 0 24 16" className={`${className} inline-block rounded-[2px] shadow-sm shrink-0`} title="Australia">
        <rect width="24" height="16" fill="#00008B" />
        <path d="M0,0 L12,8 M12,0 L0,8" stroke="#FFFFFF" strokeWidth="1.5" />
        <path d="M6,0 V8 M0,4 H12" stroke="#FFFFFF" strokeWidth="2.5" />
        <path d="M6,0 V8 M0,4 H12" stroke="#FF0000" strokeWidth="1.4" />
        <circle cx="6" cy="12" r="1.4" fill="#FFFFFF" />
        <circle cx="18" cy="4" r="0.9" fill="#FFFFFF" />
        <circle cx="16" cy="8" r="0.9" fill="#FFFFFF" />
        <circle cx="20" cy="7" r="0.9" fill="#FFFFFF" />
        <circle cx="18" cy="12" r="0.9" fill="#FFFFFF" />
      </svg>
    );
  }

  if (name === 'Japan') {
    return (
      <svg viewBox="0 0 24 16" className={`${className} inline-block rounded-[2px] shadow-sm border border-black/10 shrink-0`} title="Japan">
        <rect width="24" height="16" fill="#FFFFFF" />
        <circle cx="12" cy="8" r="4.2" fill="#BC002D" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 16" className={`${className} inline-block rounded-[2px] shadow-sm shrink-0`} title="International">
      <rect width="24" height="16" fill="#2B5B84" />
      <circle cx="12" cy="8" r="5" fill="none" stroke="#FFFFFF" strokeWidth="1.2" />
      <ellipse cx="12" cy="8" rx="2.5" ry="5" fill="none" stroke="#FFFFFF" strokeWidth="1" />
      <line x1="7" y1="8" x2="17" y2="8" stroke="#FFFFFF" strokeWidth="1" />
    </svg>
  );
}
