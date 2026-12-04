import React, { useState } from 'react';
import { SvgArtKind } from '../types/mall';
import { CutoutImage } from './CutoutImage';

interface ProductArtworkProps {
  imageUrl?: string;
  svgArt: SvgArtKind;
  alt: string;
  theme?: 'dark' | 'light' | 'gaming';
  className?: string;
  filterCss?: string;
}

export const ProductArtwork: React.FC<ProductArtworkProps> = ({
  imageUrl,
  svgArt,
  alt,
  theme = 'dark',
  className = '',
  filterCss = 'none',
}) => {
  const [imgError] = useState(false);

  if (imageUrl && !imgError) {
    return (
      <div
        className={`w-full h-full flex items-center justify-center p-5 relative overflow-hidden ${
          theme === 'light'
            ? 'bg-[#efeae0]'
            : theme === 'gaming'
            ? 'bg-gradient-to-br from-[#0d0b1c] via-[#13102b] to-[#0b1228]'
            : 'bg-[#111116]'
        }`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              theme === 'light'
                ? 'radial-gradient(circle at 50% 48%, rgba(180,138,90,0.16), transparent 68%)'
                : theme === 'gaming'
                ? 'radial-gradient(circle at 50% 48%, rgba(139,92,246,0.22), transparent 68%)'
                : 'radial-gradient(circle at 50% 48%, rgba(212,175,122,0.16), transparent 68%)',
          }}
        />
        <CutoutImage
          src={imageUrl}
          alt={alt}
          filterCss={filterCss}
          fallbackFit="cover"
          className={`relative z-10 w-full h-full drop-shadow-[0_22px_32px_rgba(0,0,0,0.45)] ${className}`}
        />
      </div>
    );
  }

  const bgClass =
    theme === 'light'
      ? 'bg-[#efece4] text-[#292524]'
      : theme === 'gaming'
      ? 'bg-gradient-to-br from-[#0e0c1d] via-[#121029] to-[#0b132b] text-indigo-300'
      : 'bg-[#141417] text-zinc-300';

  const strokeAccent =
    theme === 'light'
      ? '#b48a5a'
      : theme === 'gaming'
      ? '#8b5cf6'
      : '#d4af7a';

  return (
    <div
      className={`w-full h-full flex flex-col items-center justify-center relative overflow-hidden p-6 ${bgClass} ${className}`}
      role="img"
      aria-label={alt}
    >
      <div
        className="absolute inset-0 opacity-20 pointer-events-none"
        style={{
          backgroundImage:
            theme === 'gaming'
              ? 'radial-gradient(circle at 30% 25%, rgba(139,92,246,0.35), transparent 55%), radial-gradient(circle at 75% 75%, rgba(59,130,246,0.3), transparent 55%)'
              : 'radial-gradient(circle at 50% 35%, rgba(255,255,255,0.08), transparent 65%)',
        }}
      />
      <svg
        viewBox="0 0 200 150"
        fill="none"
        className="w-4/5 h-4/5 max-w-[220px] relative z-10"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {svgArt === 'cargo' && (
          <g>
            <path d="M62 22h76l6 28-14 78h-22l-8-52-8 52H70L56 50l6-28Z" />
            <path d="M62 32h76" strokeOpacity="0.4" />
            <rect x="57" y="58" width="16" height="22" rx="2" stroke={strokeAccent} />
            <rect x="127" y="58" width="16" height="22" rx="2" stroke={strokeAccent} />
            <path d="M98 22v22" strokeOpacity="0.5" />
          </g>
        )}
        {(svgArt === 'tee' || svgArt === 'jersey' || svgArt === 'tank') && (
          <g>
            {svgArt === 'tank' ? (
              <path d="M74 24h14c4 10 20 10 24 0h14l8 30v74H66V54l8-30Z" />
            ) : (
              <path d="M68 24c8 8 56 8 64 0l24 18-12 22-14-8v72H70V56l-14 8-12-22 24-18Z" />
            )}
            <path d="M84 26c6 10 26 10 32 0" stroke={strokeAccent} />
            {svgArt === 'jersey' && (
              <text
                x="100"
                y="84"
                textAnchor="middle"
                fill="currentColor"
                stroke="none"
                fontSize="24"
                fontWeight="700"
              >
                27
              </text>
            )}
          </g>
        )}
        {(svgArt === 'overshirt' || svgArt === 'thermal') && (
          <g>
            <path d="M72 24l14 8h28l14-8 24 14 8 42-16 4-8-28v72H64V56l-8 28-16-4 8-42 24-14Z" />
            {svgArt === 'overshirt' ? (
              <path d="M100 32v96" stroke={strokeAccent} />
            ) : (
              <path d="M78 44h44M78 60h44M78 76h44" strokeOpacity="0.25" />
            )}
          </g>
        )}
        {(svgArt === 'jacket' || svgArt === 'varsity') && (
          <g>
            <path d="M70 24h60l28 24-10 42-14-4-4-24v64H70V62l-4 24-14 4-10-42 28-24Z" />
            <path d="M100 24v102" stroke={strokeAccent} />
            {svgArt === 'varsity' && (
              <circle cx="84" cy="60" r="8" stroke={strokeAccent} />
            )}
          </g>
        )}
        {svgArt === 'hoodie' && (
          <g>
            <path d="M78 24c6-8 38-8 44 0l28 20-10 40-14-4-4-20v66H78V60l-4 20-14 4-10-40 28-20Z" />
            <path d="M88 42v20M112 42v20" stroke={strokeAccent} />
          </g>
        )}
        {svgArt === 'court' && (
          <g>
            <path d="M36 96c0-18 14-30 30-30l24-22 26 20c18 4 38 6 48 18v14H36Z" />
            <path d="M34 96h132v14c0 4-4 8-8 8H42c-4 0-8-4-8-8V96Z" />
            <path d="M82 64l34 18" stroke={strokeAccent} />
            <path d="M92 48l10 6M100 54l10 6" strokeOpacity="0.6" />
          </g>
        )}
        {svgArt === 'slipon' && (
          <g>
            <path d="M40 94c4-22 22-34 44-34 22 0 36 14 58 20 14 4 22 10 22 18H40v-4Z" />
            <path d="M38 98h128c2 10-8 16-24 16H56c-12 0-18-6-18-16Z" />
            <path d="M56 76c18-6 42-4 64 8" stroke={strokeAccent} />
          </g>
        )}
        {svgArt === 'carekit' && (
          <g>
            <rect x="44" y="42" width="38" height="76" rx="4" />
            <rect x="52" y="28" width="22" height="14" rx="2" stroke={strokeAccent} />
            <rect x="94" y="72" width="62" height="22" rx="4" />
            <path d="M98 94v18M108 94v18M118 94v18M128 94v18M138 94v18M148 94v18" strokeOpacity="0.65" />
          </g>
        )}
        {(svgArt === 'runner' || svgArt === 'hightop') && (
          <g>
            <path d="M36 96c0-20 14-32 30-32l24-24 28 22c18 4 38 8 46 20v14H36Z" />
            <path d="M34 96h132v16H34z" stroke={strokeAccent} />
          </g>
        )}
        {svgArt === 'vessel' && (
          <g>
            <path d="M82 32h36l-4 14c16 14 22 34 14 54-4 10-10 18-14 22H86c-4-4-10-12-14-22-8-20-2-40 14-54l-4-14Z" />
            <ellipse cx="100" cy="32" rx="18" ry="4" stroke={strokeAccent} />
            <path d="M78 72c12 4 32 4 44 0" strokeOpacity="0.4" />
          </g>
        )}
        {svgArt === 'throw' && (
          <g>
            <rect x="52" y="34" width="96" height="72" rx="4" />
            <path d="M52 54h96M52 74h96" strokeOpacity="0.35" />
            <path d="M60 106v14M74 106v14M88 106v14M102 106v14M116 106v14M130 106v14M140 106v14" stroke={strokeAccent} />
          </g>
        )}
        {svgArt === 'tray' && (
          <g>
            <ellipse cx="100" cy="78" rx="64" ry="22" />
            <ellipse cx="100" cy="74" rx="54" ry="15" stroke={strokeAccent} />
            <path d="M36 78v10c0 12 28 22 64 22s64-10 64-22V78" />
          </g>
        )}
        {svgArt === 'diffuser' && (
          <g>
            <rect x="74" y="64" width="52" height="58" rx="6" />
            <rect x="88" y="52" width="24" height="12" rx="2" stroke={strokeAccent} />
            <path d="M94 52L76 22M100 52V18M106 52l18-30" strokeOpacity="0.7" />
          </g>
        )}
        {svgArt === 'lamp' && (
          <g>
            <ellipse cx="100" cy="54" rx="34" ry="20" stroke={strokeAccent} />
            <rect x="84" y="74" width="32" height="46" rx="4" />
          </g>
        )}
        {svgArt === 'mouse' && (
          <g>
            <path d="M100 28c22 0 34 18 34 46 0 28-14 48-34 48s-34-20-34-48c0-28 12-46 34-46Z" />
            <path d="M100 28v32M70 60h60" strokeOpacity="0.5" />
            <rect x="96" y="38" width="8" height="14" rx="4" stroke={strokeAccent} />
          </g>
        )}
        {svgArt === 'headset' && (
          <g>
            <path d="M54 84V66c0-24 20-42 46-42s46 18 46 42v18" />
            <rect x="44" y="74" width="20" height="36" rx="8" stroke={strokeAccent} />
            <rect x="136" y="74" width="20" height="36" rx="8" stroke={strokeAccent} />
            <path d="M64 102c10 14 24 18 38 18" strokeOpacity="0.7" />
          </g>
        )}
        {svgArt === 'console' && (
          <g>
            <path d="M72 24h56l8 102H64l8-102Z" />
            <path d="M84 36v78" stroke={strokeAccent} strokeWidth="2" />
            <path d="M116 36v78" stroke="#3b82f6" strokeWidth="2" />
            <circle cx="100" cy="108" r="3" />
          </g>
        )}
        {svgArt === 'monitor' && (
          <g>
            <rect x="34" y="28" width="132" height="74" rx="4" />
            <rect x="40" y="34" width="120" height="62" rx="2" stroke={strokeAccent} strokeOpacity="0.7" />
            <path d="M100 102v20M76 122h48" />
          </g>
        )}
        {svgArt === 'keyboard' && (
          <g>
            <rect x="32" y="44" width="136" height="62" rx="5" />
            <path d="M44 58h112M44 72h112M44 86h112" stroke={strokeAccent} strokeOpacity="0.65" />
          </g>
        )}
      </svg>
    </div>
  );
};
