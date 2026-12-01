import { useState } from 'react';
import type { VisualType } from '../types/store.ts';

interface ProductVisualProps {
  imageUrl?: string;
  visualType: VisualType;
  alt: string;
  accentHex?: string;
  className?: string;
  preferStudioSvg?: boolean;
}

export function ProductVisual({
  imageUrl,
  visualType,
  alt,
  accentHex = '#27272A',
  className = '',
  preferStudioSvg = false,
}: ProductVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (imageUrl && !preferStudioSvg && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-[#F5F5F7] ${className}`}>
        <img
          src={imageUrl}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-b from-[#F8F8FA] to-[#EEEEF3] ${className}`}
      role="img"
      aria-label={alt}
    >
      {/* Subtle architectural travertine pedestal shadow */}
      <svg
        viewBox="0 0 320 260"
        className="h-full w-full max-h-full max-w-full p-4 transition-transform duration-300 group-hover:scale-[1.03]"
        fill="none"
      >
        <defs>
          <radialGradient id={`pedestal-${visualType}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#0F0F14" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#0F0F14" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`sheen-${visualType}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.12" />
          </linearGradient>
        </defs>

        <ellipse cx="160" cy="222" rx="84" ry="12" fill={`url(#pedestal-${visualType})`} />

        {renderStudioSilhouette(visualType, accentHex, `url(#sheen-${visualType})`)}
      </svg>
    </div>
  );
}

function renderStudioSilhouette(type: VisualType, color: string, sheen: string) {
  switch (type) {
    case 'coat':
    case 'jacket':
      return (
        <g>
          <path
            d="M112 52 L140 42 L160 58 L180 42 L208 52 L238 112 L218 122 L202 88 L202 206 L118 206 L118 88 L102 122 L82 112 Z"
            fill={color}
          />
          <path d="M140 42 L160 92 L180 42 L160 58 Z" fill="#FFFFFF" fillOpacity="0.88" />
          <path d="M160 92 L160 206" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="1.5" />
          <circle cx="152" cy="126" r="3" fill="#FFFFFF" fillOpacity="0.65" />
          <circle cx="152" cy="152" r="3" fill="#FFFFFF" fillOpacity="0.65" />
          <circle cx="152" cy="178" r="3" fill="#FFFFFF" fillOpacity="0.65" />
          <rect x="128" y="138" width="22" height="24" rx="2" fill={sheen} />
          <rect x="170" y="138" width="22" height="24" rx="2" fill={sheen} />
        </g>
      );

    case 'shirt':
    case 'blouse':
      return (
        <g>
          <path
            d="M116 54 L142 44 L160 62 L178 44 L204 54 L232 104 L212 116 L196 86 L196 200 L124 200 L124 86 L108 116 L88 104 Z"
            fill={color}
          />
          <path d="M142 44 L160 64 L178 44 L170 40 L160 52 L150 40 Z" fill="#FFFFFF" fillOpacity="0.55" />
          <path d="M160 64 L160 198" stroke="#0F0F14" strokeOpacity="0.16" strokeWidth="1.5" />
          <rect x="124" y="54" width="72" height="146" fill={sheen} fillOpacity="0.4" />
        </g>
      );

    case 'knit':
      return (
        <g>
          <path
            d="M112 58 Q160 44 208 58 L236 116 L216 126 L198 92 L198 202 L122 202 L122 92 L104 126 L84 116 Z"
            fill={color}
          />
          <ellipse cx="160" cy="54" rx="24" ry="8" fill="#FFFFFF" fillOpacity="0.25" />
          <rect x="122" y="188" width="76" height="14" rx="2" fill="#0F0F14" fillOpacity="0.16" />
          <path d="M132 95 H188 M132 115 H188 M132 135 H188 M132 155 H188" stroke="#FFFFFF" strokeOpacity="0.14" strokeWidth="1.2" />
        </g>
      );

    case 'serum':
      return (
        <g>
          <rect x="148" y="42" width="24" height="22" rx="10" fill="#18181B" />
          <rect x="140" y="62" width="40" height="16" rx="3" fill="#27272A" />
          <path d="M132 88 Q132 78 144 78 H176 Q188 78 188 88 V204 Q188 214 176 214 H144 Q132 214 132 204 Z" fill={color} />
          <rect x="136" y="108" width="48" height="72" rx="3" fill="#FAF9F6" />
          <rect x="144" y="124" width="32" height="4" rx="2" fill="#0F0F14" />
          <rect x="146" y="136" width="28" height="2.5" rx="1" fill="#6D28D9" />
          <rect x="144" y="148" width="32" height="2" rx="1" fill="#A1A1AA" />
          <rect x="138" y="84" width="10" height="120" rx="5" fill="#FFFFFF" fillOpacity="0.22" />
        </g>
      );

    case 'cream':
    case 'balm':
      return (
        <g>
          <rect x="108" y="102" width="104" height="26" rx="8" fill={color} />
          <rect x="108" y="128" width="104" height="82" rx="12" fill={color} />
          <rect x="108" y="128" width="104" height="82" rx="12" fill={sheen} />
          <rect x="108" y="126" width="104" height="4" fill="#0F0F14" fillOpacity="0.16" />
          <rect x="128" y="154" width="64" height="4" rx="2" fill="#0F0F14" fillOpacity="0.72" />
          <rect x="136" y="166" width="48" height="2.5" rx="1" fill="#6D28D9" fillOpacity="0.8" />
        </g>
      );

    case 'cleanser':
    case 'spf':
    case 'tint':
      return (
        <g>
          <rect x="144" y="42" width="32" height="24" rx="4" fill="#18181B" />
          <path d="M126 78 Q126 66 140 66 H180 Q194 66 194 78 L188 202 Q188 214 176 214 H144 Q132 214 132 202 Z" fill={color} />
          <rect x="136" y="100" width="48" height="84" rx="4" fill="#FFFFFF" fillOpacity="0.9" />
          <rect x="146" y="122" width="28" height="4" rx="2" fill="#0F0F14" />
          <rect x="148" y="134" width="24" height="2.5" rx="1" fill="#6D28D9" />
        </g>
      );

    case 'watch':
    case 'watchband':
      return (
        <g>
          <rect x="142" y="34" width="36" height="58" rx="6" fill="#27272A" />
          <rect x="142" y="168" width="36" height="58" rx="6" fill="#27272A" />
          <circle cx="160" cy="130" r="46" fill={color} />
          <circle cx="160" cy="130" r="40" fill="#141418" />
          <circle cx="160" cy="130" r="35" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="1" />
          <line x1="160" y1="130" x2="160" y2="104" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="160" y1="130" x2="178" y2="140" stroke="#6D28D9" strokeWidth="2" strokeLinecap="round" />
          <circle cx="160" cy="130" r="3" fill="#FFFFFF" />
        </g>
      );

    case 'bag':
    case 'duffle':
      return (
        <g>
          <path d="M132 92 C132 62, 188 62, 188 92" stroke={color} strokeWidth="7" strokeLinecap="round" fill="none" />
          <rect x="92" y="92" width="136" height="114" rx="14" fill={color} />
          <rect x="92" y="92" width="136" height="54" rx="14" fill={sheen} />
          <rect x="150" y="138" width="20" height="14" rx="4" fill="#E4E4EA" />
          <circle cx="160" cy="145" r="3" fill="#0F0F14" />
        </g>
      );

    case 'sunglasses':
      return (
        <g>
          <path d="M74 114 H246" stroke={color} strokeWidth="6" strokeLinecap="round" />
          <rect x="78" y="110" width="70" height="52" rx="18" fill={color} />
          <rect x="172" y="110" width="70" height="52" rx="18" fill={color} />
          <rect x="85" y="117" width="56" height="38" rx="12" fill="#18181B" fillOpacity="0.85" />
          <rect x="179" y="117" width="56" height="38" rx="12" fill="#18181B" fillOpacity="0.85" />
          <path d="M94 126 L112 146" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="4" strokeLinecap="round" />
          <path d="M188 126 L206 146" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="4" strokeLinecap="round" />
        </g>
      );

    case 'scarf':
    case 'belt':
      return (
        <g>
          <rect x="84" y="72" width="152" height="118" rx="10" fill={color} />
          <rect x="98" y="86" width="124" height="90" rx="4" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="2" />
          <circle cx="160" cy="131" r="24" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="2" />
        </g>
      );

    case 'headphones':
      return (
        <g>
          <path d="M98 142 C98 70, 222 70, 222 142" stroke={color} strokeWidth="14" strokeLinecap="round" fill="none" />
          <rect x="82" y="132" width="32" height="62" rx="14" fill={color} />
          <rect x="206" y="132" width="32" height="62" rx="14" fill={color} />
          <rect x="104" y="138" width="12" height="50" rx="6" fill="#0F0F14" fillOpacity="0.5" />
          <rect x="204" y="138" width="12" height="50" rx="6" fill="#0F0F14" fillOpacity="0.5" />
          <circle cx="98" cy="163" r="6" fill="#6D28D9" fillOpacity="0.85" />
          <circle cx="222" cy="163" r="6" fill="#6D28D9" fillOpacity="0.85" />
        </g>
      );

    case 'phone':
      return (
        <g>
          <rect x="116" y="42" width="88" height="176" rx="18" fill={color} />
          <rect x="122" y="48" width="76" height="164" rx="14" fill="#111116" />
          <rect x="148" y="54" width="24" height="6" rx="3" fill="#27272A" />
          <circle cx="160" cy="128" r="24" fill="#6D28D9" fillOpacity="0.28" />
          <circle cx="160" cy="128" r="10" fill="#6D28D9" fillOpacity="0.7" />
        </g>
      );

    case 'charger':
    case 'speaker':
      return (
        <g>
          <rect x="112" y="72" width="96" height="134" rx="22" fill={color} />
          <rect x="112" y="72" width="96" height="134" rx="22" fill={sheen} />
          <ellipse cx="160" cy="84" rx="34" ry="8" fill="#18181B" fillOpacity="0.4" />
          <circle cx="160" cy="138" r="22" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="2" />
          <circle cx="160" cy="138" r="4" fill="#6D28D9" />
        </g>
      );

    case 'keyboard':
      return (
        <g>
          <rect x="58" y="92" width="204" height="92" rx="10" fill={color} />
          <rect x="68" y="102" width="184" height="72" rx="6" fill="#18181B" fillOpacity="0.22" />
          {[0, 1, 2, 3].map((row) =>
            [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((col) => (
              <rect
                key={`${row}-${col}`}
                x={74 + col * 17}
                y={108 + row * 15}
                width={row === 3 && col === 4 ? 46 : 13}
                height="11"
                rx="2"
                fill={row === 0 && col === 0 ? '#6D28D9' : '#F4F4F6'}
                fillOpacity={row === 0 && col === 0 ? 0.95 : 0.9}
              />
            ))
          )}
        </g>
      );
  }
}
