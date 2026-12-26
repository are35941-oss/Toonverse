import React, { useState } from 'react';
import { PosterMotif, ToonItem } from '../types/toon';

interface ShowArtworkProps {
  item: ToonItem;
  className?: string;
  priority?: boolean;
}

function MotifArtwork({
  motif,
  accent,
  bgFrom,
  bgTo,
  title,
}: {
  motif: PosterMotif;
  accent: string;
  bgFrom: string;
  bgTo: string;
  title: string;
}) {
  const renderMotifSvg = () => {
    switch (motif) {
      case 'school':
        return (
          <g>
            <circle cx="290" cy="70" r="95" fill={accent} opacity="0.18" />
            <path d="M40 190 L130 110 L220 190 Z" fill={accent} opacity="0.22" />
            <rect x="200" y="95" width="130" height="80" rx="8" fill="#0B0F19" opacity="0.45" />
            <polygon points="265,65 280,105 320,105 288,128 300,168 265,145 230,168 242,128 210,105 250,105" fill={accent} opacity="0.9" />
            <circle cx="95" cy="80" r="24" fill="#FFFFFF" opacity="0.14" />
            <path d="M0 175 Q180 140 400 180 L400 225 L0 225 Z" fill="#0B0F19" opacity="0.55" />
          </g>
        );
      case 'flute':
        return (
          <g>
            <circle cx="200" cy="112" r="90" fill={accent} opacity="0.16" />
            <path d="M60 155 Q200 60 340 135" stroke={accent} strokeWidth="6" fill="none" strokeLinecap="round" opacity="0.85" />
            <ellipse cx="295" cy="85" rx="34" ry="18" transform="rotate(-25 295 85)" fill="#00E5FF" opacity="0.4" />
            <ellipse cx="295" cy="85" rx="18" ry="9" transform="rotate(-25 295 85)" fill={accent} opacity="0.9" />
            <circle cx="145" cy="118" r="4" fill="#FFFFFF" opacity="0.8" />
            <circle cx="170" cy="108" r="4" fill="#FFFFFF" opacity="0.8" />
            <circle cx="195" cy="103" r="4" fill="#FFFFFF" opacity="0.8" />
          </g>
        );
      case 'cop':
        return (
          <g>
            <polygon points="200,26 248,66 232,148 200,178 168,148 152,66" fill={accent} opacity="0.24" stroke={accent} strokeWidth="2.5" />
            <polygon points="200,52 214,88 250,88 221,110 232,146 200,124 168,146 179,110 150,88 186,88" fill="#FACC15" opacity="0.9" />
            <line x1="20" y1="190" x2="380" y2="35" stroke="#FFFFFF" strokeWidth="1.5" opacity="0.12" />
            <line x1="40" y1="210" x2="395" y2="60" stroke={accent} strokeWidth="2" opacity="0.25" />
          </g>
        );
      case 'sorcery':
        return (
          <g>
            <circle cx="200" cy="112" r="82" fill="none" stroke={accent} strokeWidth="2.5" strokeDasharray="8 6" opacity="0.7" />
            <circle cx="200" cy="112" r="56" fill="none" stroke="#A855F7" strokeWidth="2" opacity="0.85" />
            <circle cx="200" cy="112" r="28" fill={accent} opacity="0.25" />
            <path d="M200 18 L200 206 M106 112 L294 112" stroke={accent} strokeWidth="1.5" opacity="0.35" />
            <circle cx="200" cy="112" r="10" fill="#FFFFFF" opacity="0.9" />
          </g>
        );
      case 'monster':
        return (
          <g>
            <circle cx="200" cy="112" r="76" fill={accent} opacity="0.18" />
            <path d="M135 112 A65 65 0 0 1 265 112 Z" fill="#EF4444" opacity="0.85" />
            <path d="M135 112 A65 65 0 0 0 265 112 Z" fill="#F8FAFC" opacity="0.9" />
            <rect x="135" y="106" width="130" height="12" fill="#0B0F19" />
            <circle cx="200" cy="112" r="20" fill="#0B0F19" />
            <circle cx="200" cy="112" r="11" fill={accent} />
            <path d="M70 55 L110 85 L92 105 Z" fill={accent} opacity="0.7" />
            <path d="M330 165 L290 135 L308 115 Z" fill={accent} opacity="0.7" />
          </g>
        );
      case 'mythic':
        return (
          <g>
            <circle cx="200" cy="105" r="78" fill={accent} opacity="0.2" />
            <circle cx="200" cy="105" r="54" fill="none" stroke={accent} strokeWidth="2" opacity="0.7" />
            <path d="M120 185 Q200 130 280 185" fill="#0B0F19" opacity="0.65" />
            <path d="M165 65 Q200 35 235 65 Q200 95 165 65 Z" fill="#38BDF8" opacity="0.75" />
            <circle cx="200" cy="65" r="7" fill={accent} />
          </g>
        );
      case 'mace':
        return (
          <g>
            <circle cx="275" cy="80" r="90" fill={accent} opacity="0.22" />
            <line x1="120" y1="175" x2="245" y2="75" stroke={accent} strokeWidth="10" strokeLinecap="round" />
            <circle cx="255" cy="68" r="32" fill={accent} opacity="0.9" />
            <circle cx="255" cy="68" r="18" fill="#FEF3C7" opacity="0.5" />
            <path d="M40 195 Q180 145 360 195" fill="#0B0F19" opacity="0.5" />
          </g>
        );
      case 'mecha':
        return (
          <g>
            <polygon points="200,32 272,82 252,175 148,175 128,82" fill="#0B0F19" opacity="0.55" stroke={accent} strokeWidth="2.5" />
            <polygon points="168,94 192,102 184,114 162,108" fill={accent} />
            <polygon points="232,94 208,102 216,114 238,108" fill={accent} />
            <circle cx="200" cy="144" r="16" fill={accent} opacity="0.85" />
            <line x1="60" y1="45" x2="135" y2="105" stroke={accent} strokeWidth="1.5" opacity="0.35" />
            <line x1="340" y1="45" x2="265" y2="105" stroke={accent} strokeWidth="1.5" opacity="0.35" />
          </g>
        );
      case 'jungle':
        return (
          <g>
            <circle cx="290" cy="70" r="60" fill={accent} opacity="0.22" />
            <path d="M40 225 C65 130, 120 110, 145 225 Z" fill="#052E16" opacity="0.85" />
            <path d="M240 225 C270 100, 335 120, 365 225 Z" fill="#052E16" opacity="0.85" />
            <path d="M120 225 C155 110, 245 110, 280 225 Z" fill={accent} opacity="0.26" />
            <circle cx="200" cy="86" r="24" fill={accent} opacity="0.8" />
          </g>
        );
      case 'cosmic':
        return (
          <g>
            <ellipse cx="200" cy="112" rx="135" ry="42" transform="rotate(-18 200 112)" fill="none" stroke={accent} strokeWidth="3" opacity="0.65" />
            <circle cx="200" cy="112" r="48" fill={accent} opacity="0.3" />
            <circle cx="200" cy="112" r="26" fill="#FFFFFF" opacity="0.85" />
            <circle cx="95" cy="64" r="5" fill="#FFFFFF" opacity="0.8" />
            <circle cx="315" cy="155" r="4" fill={accent} opacity="0.9" />
            <circle cx="290" cy="52" r="3" fill="#FFFFFF" opacity="0.6" />
          </g>
        );
      case 'train':
        return (
          <g>
            <path d="M0 170 L400 120 L400 225 L0 225 Z" fill="#0B0F19" opacity="0.65" />
            <rect x="85" y="75" width="215" height="84" rx="10" fill="#111827" stroke={accent} strokeWidth="2.5" />
            <rect x="110" y="94" width="44" height="30" rx="4" fill={accent} opacity="0.85" />
            <rect x="172" y="94" width="44" height="30" rx="4" fill="#FBBF24" opacity="0.75" />
            <rect x="234" y="94" width="44" height="30" rx="4" fill={accent} opacity="0.85" />
            <path d="M25 65 Q130 20 295 48" stroke={accent} strokeWidth="4" fill="none" opacity="0.7" />
          </g>
        );
      case 'spider':
        return (
          <g>
            <circle cx="200" cy="112" r="95" fill="none" stroke={accent} strokeWidth="1.5" opacity="0.35" />
            <circle cx="200" cy="112" r="62" fill="none" stroke="#00E5FF" strokeWidth="1.5" opacity="0.45" />
            <circle cx="200" cy="112" r="30" fill={accent} opacity="0.25" />
            <path d="M80 25 L320 198 M320 25 L80 198 M200 10 L200 215 M40 112 L360 112" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.2" />
            <ellipse cx="200" cy="112" rx="18" ry="26" fill={accent} opacity="0.9" />
          </g>
        );
      case 'shuriken':
        return (
          <g>
            <circle cx="200" cy="112" r="82" fill={accent} opacity="0.14" />
            <polygon points="200,40 220,92 272,112 220,132 200,184 180,132 128,112 180,92" fill={accent} opacity="0.9" />
            <circle cx="200" cy="112" r="14" fill="#0B0F19" />
            <line x1="40" y1="60" x2="135" y2="95" stroke="#FFFFFF" strokeWidth="1.5" opacity="0.25" />
            <line x1="265" y1="129" x2="360" y2="164" stroke="#FFFFFF" strokeWidth="1.5" opacity="0.25" />
          </g>
        );
      case 'cape':
        return (
          <g>
            <circle cx="200" cy="112" r="86" fill={accent} opacity="0.18" />
            <path d="M110 185 Q185 75 290 60 Q255 135 235 190 Z" fill={accent} opacity="0.82" />
            <circle cx="210" cy="96" r="24" fill="#FFFFFF" opacity="0.9" />
            <path d="M192 92 L228 92 L224 104 L196 104 Z" fill="#0B0F19" />
          </g>
        );
      case 'beyblade':
        return (
          <g>
            <circle cx="200" cy="112" r="84" fill="none" stroke={accent} strokeWidth="3" strokeDasharray="16 8" opacity="0.7" />
            <circle cx="200" cy="112" r="56" fill={accent} opacity="0.24" stroke="#FFFFFF" strokeWidth="2" />
            <polygon points="200,66 240,112 200,158 160,112" fill={accent} opacity="0.9" />
            <circle cx="200" cy="112" r="14" fill="#0B0F19" />
          </g>
        );
      case 'spy':
        return (
          <g>
            <rect x="115" y="78" width="170" height="58" rx="14" fill="#0B0F19" stroke={accent} strokeWidth="3" />
            <path d="M135 95 L185 95 L175 118 L135 118 Z" fill={accent} opacity="0.8" />
            <path d="M265 95 L215 95 L225 118 L265 118 Z" fill={accent} opacity="0.8" />
            <circle cx="200" cy="112" r="90" fill="none" stroke={accent} strokeWidth="1" opacity="0.25" />
          </g>
        );
      case 'elemental':
        return (
          <g>
            <circle cx="135" cy="112" r="42" fill="#EF4444" opacity="0.55" />
            <circle cx="200" cy="86" r="44" fill="#FACC15" opacity="0.55" />
            <circle cx="265" cy="112" r="42" fill="#00E5FF" opacity="0.55" />
            <polygon points="200,56 218,108 242,108 192,168 205,120 180,120" fill="#FFFFFF" opacity="0.9" />
          </g>
        );
      case 'spyfamily':
        return (
          <g>
            <circle cx="200" cy="112" r="82" fill={accent} opacity="0.16" />
            <polygon points="200,48 228,96 200,144 172,96" fill={accent} opacity="0.85" />
            <circle cx="142" cy="138" r="24" fill="#F472B6" opacity="0.7" />
            <circle cx="258" cy="138" r="24" fill="#38BDF8" opacity="0.7" />
            <line x1="65" y1="176" x2="335" y2="176" stroke="#FFFFFF" strokeWidth="2" opacity="0.2" />
          </g>
        );
      case 'onepunch':
        return (
          <g>
            <circle cx="200" cy="112" r="95" fill={accent} opacity="0.18" />
            <circle cx="200" cy="112" r="54" fill="#EF4444" opacity="0.88" />
            <polygon points="90,48 152,96 134,114" fill="#FACC15" opacity="0.9" />
            <polygon points="310,48 248,96 266,114" fill="#FACC15" opacity="0.9" />
            <polygon points="200,26 212,68 188,68" fill="#FFFFFF" opacity="0.85" />
          </g>
        );
      default:
        return (
          <g>
            <circle cx="200" cy="112" r="76" fill={accent} opacity="0.2" />
            <polygon points="180,82 238,112 180,142" fill={accent} opacity="0.9" />
          </g>
        );
    }
  };

  return (
    <div
      className="relative w-full h-full overflow-hidden select-none"
      style={{
        background: `radial-gradient(circle at 75% 25%, ${accent}33 0%, transparent 55%), linear-gradient(135deg, ${bgFrom} 0%, ${bgTo} 100%)`,
      }}
      aria-label={title}
    >
      <svg
        viewBox="0 0 400 225"
        className="w-full h-full object-cover"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <pattern id={`grid-${motif}`} width="24" height="24" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1" fill="#FFFFFF" opacity="0.06" />
          </pattern>
        </defs>
        <rect width="400" height="225" fill={`url(#grid-${motif})`} />
        {renderMotifSvg()}
      </svg>
      <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F19]/90 via-transparent to-transparent" />
      <div className="absolute bottom-3 left-3.5 right-3.5 pointer-events-none">
        <p className="font-display text-sm font-bold tracking-tight text-white/95 line-clamp-1 drop-shadow">
          {title}
        </p>
      </div>
    </div>
  );
}

export const ShowArtwork: React.FC<ShowArtworkProps> = ({
  item,
  className = '',
  priority = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (item.imageUrl && !imgFailed) {
    return (
      <img
        src={item.imageUrl}
        alt={item.title}
        referrerPolicy="no-referrer"
        loading={priority ? 'eager' : 'lazy'}
        onError={() => setImgFailed(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  return (
    <div className={`w-full h-full ${className}`}>
      <MotifArtwork
        motif={item.posterTheme.motif}
        accent={item.posterTheme.accent}
        bgFrom={item.posterTheme.bgFrom}
        bgTo={item.posterTheme.bgTo}
        title={item.title}
      />
    </div>
  );
};
