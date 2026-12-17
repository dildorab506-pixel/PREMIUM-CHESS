import React, { useId } from 'react';
import type { PieceColor, PieceType } from '../types/chess';

interface ChessPieceSvgProps {
  type: PieceType;
  color: PieceColor;
  className?: string;
}

export const ChessPieceSvg: React.FC<ChessPieceSvgProps> = ({
  type,
  color,
  className = 'w-full h-full',
}) => {
  const uid = useId().replace(/:/g, '');
  const ivoryId = `ivory-${uid}`;
  const obsidianId = `obsidian-${uid}`;
  const isWhite = color === 'w';
  const fillMain = isWhite ? `url(#${ivoryId})` : `url(#${obsidianId})`;
  const strokeMain = isWhite ? '#2a2217' : '#d6b25e';
  const accent = isWhite ? '#c99c38' : '#e0bc63';
  const detailStroke = isWhite ? '#3a2f20' : '#f1d687';

  return (
    <svg
      viewBox="0 0 48 48"
      className={`${className} drop-shadow-[0_3px_4px_rgba(0,0,0,0.68)] pointer-events-none select-none`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={ivoryId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fffdf8" />
          <stop offset="55%" stopColor="#efe5d2" />
          <stop offset="100%" stopColor="#cbbca0" />
        </linearGradient>
        <linearGradient id={obsidianId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#353b4d" />
          <stop offset="55%" stopColor="#1b1f2a" />
          <stop offset="100%" stopColor="#0c0e14" />
        </linearGradient>
      </defs>

      {type === 'p' && (
        <g stroke={strokeMain} strokeWidth="1.65" strokeLinejoin="round" strokeLinecap="round">
          <circle cx="24" cy="14" r="5.4" fill={fillMain} />
          <path d="M18.5 22 C18.5 19.6 29.5 19.6 29.5 22 L27 31 L21 31 Z" fill={fillMain} />
          <rect x="16" y="31" width="16" height="3.2" rx="1.4" fill={accent} />
          <path d="M12.5 39.5 C13.5 35.2 34.5 35.2 35.5 39.5 Z" fill={fillMain} />
          <rect x="11" y="39.2" width="26" height="3.3" rx="1.5" fill={accent} />
        </g>
      )}

      {type === 'r' && (
        <g stroke={strokeMain} strokeWidth="1.65" strokeLinejoin="round" strokeLinecap="round">
          <path
            d="M14 9 H18 V12.5 H22 V9 H26 V12.5 H30 V9 H34 V17 L31.5 19.5 V32 H16.5 V19.5 L14 17 Z"
            fill={fillMain}
          />
          <rect x="14.5" y="17.2" width="19" height="2.4" rx="0.8" fill={accent} />
          <path d="M16.5 25.5 H31.5" stroke={detailStroke} strokeWidth="1.2" opacity="0.6" />
          <rect x="13.5" y="32" width="21" height="3.2" rx="1.3" fill={accent} />
          <path d="M11.5 39.5 L13.5 35.2 H34.5 L36.5 39.5 Z" fill={fillMain} />
          <rect x="10.5" y="39.2" width="27" height="3.4" rx="1.5" fill={accent} />
        </g>
      )}

      {type === 'n' && (
        <g stroke={strokeMain} strokeWidth="1.65" strokeLinejoin="round" strokeLinecap="round">
          {/* Carved Staunton Knight silhouette */}
          <path
            d="M17.5 34 C16.5 27 18.2 21.5 21 17.5 C17.5 19 14.5 22.8 11.2 22.2 C9.5 21.8 9.2 19.5 10.6 17.8 L16.2 12.2 L17.6 7.5 L21.4 10.4 L24.5 7.4 L26.2 10.8 C32.2 12.2 35.5 18.2 34.5 27.5 L33 34 Z"
            fill={fillMain}
          />
          {/* Bridle, eye & sculpted mane ridge */}
          <circle cx="17.6" cy="14.5" r="1.3" fill={accent} stroke="none" />
          <path d="M26.5 13 C29.5 16 30.8 22 29.8 30" fill="none" stroke={accent} strokeWidth="1.7" />
          <path d="M12.2 20.5 L14.5 18.5" stroke={detailStroke} strokeWidth="1.3" />
          <rect x="14" y="33.5" width="20.5" height="3" rx="1.3" fill={accent} />
          <rect x="11.2" y="38.8" width="26" height="3.6" rx="1.5" fill={fillMain} />
        </g>
      )}

      {type === 'b' && (
        <g stroke={strokeMain} strokeWidth="1.65" strokeLinejoin="round" strokeLinecap="round">
          <circle cx="24" cy="7.2" r="2.3" fill={accent} />
          <path
            d="M24 10 C17 13.5 15.2 22 18.5 28.5 L17 32.5 H31 L29.5 28.5 C32.8 22 31 13.5 24 10 Z"
            fill={fillMain}
          />
          {/* Mitre slash & jewel */}
          <path d="M20.5 17.5 L27.5 24.5" stroke={accent} strokeWidth="2" />
          <circle cx="24" cy="14.5" r="1.4" fill={accent} stroke="none" />
          <rect x="15" y="32.2" width="18" height="3" rx="1.3" fill={accent} />
          <path d="M12.5 39.2 L14.5 35.2 H33.5 L35.5 39.2 Z" fill={fillMain} />
          <rect x="11" y="39.2" width="26" height="3.4" rx="1.5" fill={accent} />
        </g>
      )}

      {type === 'q' && (
        <g stroke={strokeMain} strokeWidth="1.55" strokeLinejoin="round" strokeLinecap="round">
          <circle cx="10.5" cy="13.5" r="1.9" fill={accent} />
          <circle cx="17" cy="9.8" r="1.9" fill={accent} />
          <circle cx="24" cy="8.2" r="2.2" fill={accent} />
          <circle cx="31" cy="9.8" r="1.9" fill={accent} />
          <circle cx="37.5" cy="13.5" r="1.9" fill={accent} />
          <path
            d="M11.5 15.6 L16.2 26 L17.5 11.8 L22.2 25 L24 10.6 L25.8 25 L30.5 11.8 L31.8 26 L36.5 15.6 L33 32 H15 Z"
            fill={fillMain}
          />
          <rect x="13.8" y="31.5" width="20.4" height="3.1" rx="1.3" fill={accent} />
          <path d="M11.5 39 L13.5 34.6 H34.5 L36.5 39 Z" fill={fillMain} />
          <rect x="10.5" y="39" width="27" height="3.5" rx="1.5" fill={accent} />
        </g>
      )}

      {type === 'k' && (
        <g stroke={strokeMain} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
          {/* Royal Crown Cross */}
          <path d="M24 5.5 V12.5 M20.5 8.5 H27.5" stroke={accent} strokeWidth="2.4" />
          {/* Crown Arch & Sceptre Orb Band */}
          <path
            d="M14.5 28 C11.5 20.5 15 13 21 14 C22.5 14.3 23.4 15.3 24 16.5 C24.6 15.3 25.5 14.3 27 14 C33 13 36.5 20.5 33.5 28 L32 32 H16 Z"
            fill={fillMain}
          />
          <circle cx="24" cy="22.5" r="2.2" fill={accent} stroke="none" />
          <rect x="14" y="31.8" width="20" height="3.1" rx="1.3" fill={accent} />
          <path d="M11.5 39.2 L13.8 34.9 H34.2 L36.5 39.2 Z" fill={fillMain} />
          <rect x="10.5" y="39" width="27" height="3.5" rx="1.5" fill={accent} />
        </g>
      )}
    </svg>
  );
};
