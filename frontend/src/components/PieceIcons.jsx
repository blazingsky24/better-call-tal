import React from 'react';

export function PieceSvg({ pieceKey, className = 'w-[92%] h-[92%]' }) {
  switch (pieceKey) {
    case 'wP':
      return (
        <svg viewBox="0 0 45 45" className={className}>
          <path
            d="M 22.5,6.5 C 17.5,6.5 14,10 14,14.5 C 14,17.8 16.2,20.5 19,21.5 C 15.5,24 13,28.5 13,34 L 9,34 L 9,39.5 L 36,39.5 L 36,34 L 32,34 C 32,28.5 29.5,24 26,21.5 C 28.8,20.5 31,17.8 31,14.5 C 31,10 27.5,6.5 22.5,6.5 z"
            fill="#FFFFFF"
            stroke="var(--theme-deep)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M 13,34 L 32,34" stroke="var(--theme-deep)" strokeWidth="2.2" />
        </svg>
      );
    case 'wR':
      return (
        <svg viewBox="0 0 45 45" className={className}>
          <g fill="#FFFFFF" stroke="var(--theme-deep)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M 7,39.5 L 38,39.5 L 36,34 L 9,34 L 7,39.5 z" />
            <path d="M 11,34 L 13,17 L 32,17 L 34,34 L 11,34 z" />
            <path d="M 9,17 L 9,8 L 14.5,8 L 14.5,12 L 19.5,12 L 19.5,8 L 25.5,8 L 25.5,12 L 30.5,12 L 30.5,8 L 36,8 L 36,17 L 9,17 z" />
          </g>
          <path d="M 15,21.5 L 30,21.5" stroke="var(--theme-deep)" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'wN':
      return (
        <svg viewBox="0 0 45 45" className={className}>
          <g fill="#FFFFFF" stroke="var(--theme-deep)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M 8,39.5 L 37,39.5 L 35,34.5 L 10,34.5 L 8,39.5 z" />
            <path d="M 12,34.5 C 12,26 16,23 18,20 C 14,21.5 10,23 8,21 C 6.5,19.5 8,15 12,11.5 C 14,9.5 15.5,6 17,5.5 C 19.5,7 21,8.5 22,8.5 C 29,8.5 36,14.5 35,34.5 L 12,34.5 z" />
          </g>
          <circle cx="15.5" cy="13.5" r="2" fill="var(--theme-deep)" />
          <path d="M 24,13 C 29,16 31,23 30,31" stroke="var(--theme-deep)" strokeWidth="2" fill="none" strokeLinecap="round" />
        </svg>
      );
    case 'wB':
      return (
        <svg viewBox="0 0 45 45" className={className}>
          <g fill="#FFFFFF" stroke="var(--theme-deep)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M 7,39.5 L 38,39.5 L 35.5,34.5 L 9.5,34.5 L 7,39.5 z" />
            <path d="M 11.5,34.5 C 9.5,23 13.5,13 22.5,9.5 C 31.5,13 35.5,23 33.5,34.5 L 11.5,34.5 z" />
            <circle cx="22.5" cy="6" r="3" fill="#FFFFFF" />
          </g>
          <path d="M 22.5,15 L 22.5,25 M 17.5,20 L 27.5,20" stroke="var(--theme-deep)" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M 14,30.5 L 31,30.5" stroke="var(--theme-deep)" strokeWidth="2" />
        </svg>
      );
    case 'wQ':
      return (
        <svg viewBox="0 0 45 45" className={className}>
          <g fill="#FFFFFF" stroke="var(--theme-deep)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M 7,39.5 L 38,39.5 L 35.5,34 L 9.5,34 L 7,39.5 z" />
            <path d="M 9.5,34 L 6,13.5 L 15,23.5 L 22.5,10.5 L 30,23.5 L 39,13.5 L 35.5,34 L 9.5,34 z" />
            <circle cx="6" cy="10" r="2.6" />
            <circle cx="14.5" cy="8.5" r="2.4" />
            <circle cx="22.5" cy="7" r="2.8" />
            <circle cx="30.5" cy="8.5" r="2.4" />
            <circle cx="39" cy="10" r="2.6" />
          </g>
          <path d="M 13,30 L 32,30" stroke="var(--theme-deep)" strokeWidth="2" />
        </svg>
      );
    case 'wK':
      return (
        <svg viewBox="0 0 45 45" className={className}>
          <path d="M 22.5,2.5 L 22.5,10.5 M 18.5,6.5 L 26.5,6.5" stroke="var(--theme-deep)" strokeWidth="3" strokeLinecap="round" />
          <g fill="#FFFFFF" stroke="var(--theme-deep)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M 7,39.5 L 38,39.5 L 35.5,34 L 9.5,34 L 7,39.5 z" />
            <path d="M 9.5,34 L 7.5,18 C 7.5,13 14.5,13 18,19 L 22.5,11 L 27,19 C 30.5,13 37.5,13 37.5,18 L 35.5,34 L 9.5,34 z" />
          </g>
          <path d="M 13,30 L 32,30" stroke="var(--theme-deep)" strokeWidth="2" />
        </svg>
      );
    case 'bP':
      return (
        <svg viewBox="0 0 45 45" className={className}>
          <path
            d="M 22.5,6.5 C 17.5,6.5 14,10 14,14.5 C 14,17.8 16.2,20.5 19,21.5 C 15.5,24 13,28.5 13,34 L 9,34 L 9,39.5 L 36,39.5 L 36,34 L 32,34 C 32,28.5 29.5,24 26,21.5 C 28.8,20.5 31,17.8 31,14.5 C 31,10 27.5,6.5 22.5,6.5 z"
            fill="var(--theme-deep)"
            stroke="#FFFFFF"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M 13,34 L 32,34" stroke="var(--theme-light)" strokeWidth="1.8" />
        </svg>
      );
    case 'bR':
      return (
        <svg viewBox="0 0 45 45" className={className}>
          <g fill="var(--theme-deep)" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M 7,39.5 L 38,39.5 L 36,34 L 9,34 L 7,39.5 z" />
            <path d="M 11,34 L 13,17 L 32,17 L 34,34 L 11,34 z" />
            <path d="M 9,17 L 9,8 L 14.5,8 L 14.5,12 L 19.5,12 L 19.5,8 L 25.5,8 L 25.5,12 L 30.5,12 L 30.5,8 L 36,8 L 36,17 L 9,17 z" />
          </g>
          <path d="M 15,21.5 L 30,21.5" stroke="var(--theme-light)" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'bN':
      return (
        <svg viewBox="0 0 45 45" className={className}>
          <g fill="var(--theme-deep)" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M 8,39.5 L 37,39.5 L 35,34.5 L 10,34.5 L 8,39.5 z" />
            <path d="M 12,34.5 C 12,26 16,23 18,20 C 14,21.5 10,23 8,21 C 6.5,19.5 8,15 12,11.5 C 14,9.5 15.5,6 17,5.5 C 19.5,7 21,8.5 22,8.5 C 29,8.5 36,14.5 35,34.5 L 12,34.5 z" />
          </g>
          <circle cx="15.5" cy="13.5" r="2" fill="var(--theme-light)" />
          <path d="M 24,13 C 29,16 31,23 30,31" stroke="var(--theme-light)" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </svg>
      );
    case 'bB':
      return (
        <svg viewBox="0 0 45 45" className={className}>
          <g fill="var(--theme-deep)" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M 7,39.5 L 38,39.5 L 35.5,34.5 L 9.5,34.5 L 7,39.5 z" />
            <path d="M 11.5,34.5 C 9.5,23 13.5,13 22.5,9.5 C 31.5,13 35.5,23 33.5,34.5 L 11.5,34.5 z" />
            <circle cx="22.5" cy="6" r="3" />
          </g>
          <path d="M 22.5,15 L 22.5,25 M 17.5,20 L 27.5,20" stroke="var(--theme-light)" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M 14,30.5 L 31,30.5" stroke="var(--theme-light)" strokeWidth="1.8" />
        </svg>
      );
    case 'bQ':
      return (
        <svg viewBox="0 0 45 45" className={className}>
          <g fill="var(--theme-deep)" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M 7,39.5 L 38,39.5 L 35.5,34 L 9.5,34 L 7,39.5 z" />
            <path d="M 9.5,34 L 6,13.5 L 15,23.5 L 22.5,10.5 L 30,23.5 L 39,13.5 L 35.5,34 L 9.5,34 z" />
            <circle cx="6" cy="10" r="2.5" />
            <circle cx="14.5" cy="8.5" r="2.3" />
            <circle cx="22.5" cy="7" r="2.7" />
            <circle cx="30.5" cy="8.5" r="2.3" />
            <circle cx="39" cy="10" r="2.5" />
          </g>
          <path d="M 13,30 L 32,30" stroke="var(--theme-light)" strokeWidth="1.8" />
        </svg>
      );
    case 'bK':
    default:
      return (
        <svg viewBox="0 0 45 45" className={className}>
          <path d="M 22.5,2.5 L 22.5,10.5 M 18.5,6.5 L 26.5,6.5" stroke="var(--theme-deep)" strokeWidth="3" strokeLinecap="round" />
          <g fill="var(--theme-deep)" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M 7,39.5 L 38,39.5 L 35.5,34 L 9.5,34 L 7,39.5 z" />
            <path d="M 9.5,34 L 7.5,18 C 7.5,13 14.5,13 18,19 L 22.5,11 L 27,19 C 30.5,13 37.5,13 37.5,18 L 35.5,34 L 9.5,34 z" />
          </g>
          <path d="M 13,30 L 32,30" stroke="var(--theme-light)" strokeWidth="1.8" />
        </svg>
      );
  }
}
