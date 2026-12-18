import React, { useEffect, useId, useRef, useState } from 'react';
import { getPolishStationById } from '../data/polishRadioStations';
import { InternetRadioStation } from '../types/launcher';

interface PolishRadioLogoProps {
  stationId: string;
  station?: InternetRadioStation;
  logoUrl?: string;
  alt?: string;
  className?: string;
}

function buildStationMonogram(name: string): string {
  const cleaned = name
    .replace(/\b(radio|fm|am|pl|online)\b/gi, ' ')
    .replace(/[^a-zA-Z0-9ąćęłńóśźżĄĆĘŁŃÓŚŹŻ\s]/g, ' ')
    .trim();
  const words = (cleaned || name.trim()).split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0] ?? ''}${words[1][0] ?? ''}`.toUpperCase();
  }
  return (words[0] ?? 'FM').slice(0, 3).toUpperCase();
}

/**
 * Renders an instant vector brand emblem with the station's official logo
 * overlaid seamlessly once decoded (zero blank flash or layout shift on switch).
 */
export const PolishRadioLogo: React.FC<PolishRadioLogoProps> = ({
  stationId,
  station: stationProp,
  logoUrl,
  alt,
  className = 'w-12 h-12',
}) => {
  const uid = useId().replace(/:/g, '');
  const gid = (name: string) => `${name}-${uid}`;
  const station = stationProp ?? getPolishStationById(stationId);
  const resolvedLogoUrl = logoUrl ?? (stationProp ? stationProp.logoUrl : station.logoUrl);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [imgFailed, setImgFailed] = useState<boolean>(false);
  const [imgLoaded, setImgLoaded] = useState<boolean>(false);

  useEffect(() => {
    setImgFailed(false);
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setImgLoaded(true);
    } else {
      setImgLoaded(false);
    }
  }, [stationId, resolvedLogoUrl]);

  const fallbackSvg = (() => {
    switch (stationId) {
    case 'rmf-fm':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={gid('rmfBg')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="100%" stopColor="#eab308" />
            </linearGradient>
          </defs>
          <rect width="100" height="100" fill={`url(#${gid('rmfBg')})`} />
          <rect x="0" y="66" width="100" height="34" fill="#0f172a" />
          <rect x="0" y="62" width="100" height="5" fill="#dc2626" />
          <text
            x="50"
            y="47"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="900"
            fontSize="35"
            letterSpacing="-1.5"
            fill="#0f172a"
          >
            RMF
          </text>
          <text
            x="50"
            y="89"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="900"
            fontSize="21"
            letterSpacing="3"
            fill="#fde047"
          >
            FM
          </text>
        </svg>
      );

    case 'radio-zet':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={gid('zetBg')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f43f5e" />
              <stop offset="100%" stopColor="#be123c" />
            </linearGradient>
          </defs>
          <rect width="100" height="100" fill={`url(#${gid('zetBg')})`} />
          <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="3" />
          <text
            x="50"
            y="34"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="700"
            fontSize="13"
            letterSpacing="2.4"
            fill="rgba(255,255,255,0.9)"
          >
            RADIO
          </text>
          <text
            x="50"
            y="72"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="900"
            fontSize="38"
            letterSpacing="-1"
            fill="#ffffff"
          >
            ZET
          </text>
        </svg>
      );

    case 'radio-eska':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={gid('eskaBg')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fb923c" />
              <stop offset="55%" stopColor="#ea580c" />
              <stop offset="100%" stopColor="#c2410c" />
            </linearGradient>
          </defs>
          <rect width="100" height="100" fill={`url(#${gid('eskaBg')})`} />
          <polygon points="0,78 100,56 100,100 0,100" fill="rgba(15,23,42,0.22)" />
          <text
            x="50"
            y="30"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="800"
            fontSize="12"
            letterSpacing="2.5"
            fill="rgba(255,255,255,0.88)"
          >
            RADIO
          </text>
          <text
            x="50"
            y="66"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="900"
            fontSize="31"
            fontStyle="italic"
            letterSpacing="-0.5"
            fill="#ffffff"
          >
            ESKA
          </text>
          <rect x="20" y="74" width="60" height="4" fill="#fde047" />
        </svg>
      );

    case 'rmf-maxx':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
          <rect width="100" height="100" fill="#090d16" />
          <polygon points="0,0 100,0 100,48 0,58" fill="#facc15" />
          <text
            x="50"
            y="37"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="900"
            fontSize="28"
            letterSpacing="-1"
            fill="#090d16"
          >
            RMF
          </text>
          <text
            x="50"
            y="84"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="900"
            fontSize="27"
            fontStyle="italic"
            letterSpacing="0.5"
            fill="#facc15"
          >
            MAXX
          </text>
        </svg>
      );

    case 'antyradio':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
          <rect width="100" height="100" fill="#111111" />
          <rect x="6" y="6" width="88" height="88" fill="none" stroke="#dc2626" strokeWidth="4" />
          <polygon points="6,50 94,40 94,94 6,94" fill="#b91c1c" />
          <text
            x="50"
            y="40"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="900"
            fontSize="27"
            letterSpacing="0.5"
            fill="#ffffff"
          >
            ANTY
          </text>
          <text
            x="50"
            y="77"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="900"
            fontSize="21"
            letterSpacing="1.8"
            fill="#ffffff"
          >
            RADIO
          </text>
        </svg>
      );

    case 'radio-357':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
          <rect width="100" height="100" fill="#e63946" />
          <circle cx="50" cy="50" r="42" fill="#ffffff" />
          <text
            x="50"
            y="36"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="800"
            fontSize="11"
            letterSpacing="2.4"
            fill="#64748b"
          >
            RADIO
          </text>
          <text
            x="50"
            y="70"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="900"
            fontSize="36"
            letterSpacing="-1.5"
            fill="#e63946"
          >
            357
          </text>
        </svg>
      );

    case 'nowy-swiat':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={gid('rnsBg')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0f2942" />
              <stop offset="100%" stopColor="#081626" />
            </linearGradient>
          </defs>
          <rect width="100" height="100" fill={`url(#${gid('rnsBg')})`} />
          <circle cx="50" cy="50" r="39" fill="none" stroke="#38bdf8" strokeWidth="3.5" />
          <circle cx="50" cy="50" r="31" fill="none" stroke="rgba(250,204,21,0.55)" strokeWidth="1.5" />
          <text
            x="50"
            y="57"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="900"
            fontSize="27"
            letterSpacing="1"
            fill="#ffffff"
          >
            RNŚ
          </text>
          <text
            x="50"
            y="74"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="700"
            fontSize="9"
            letterSpacing="1.2"
            fill="#38bdf8"
          >
            NOWY ŚWIAT
          </text>
        </svg>
      );

    case 'zlote-przeboje':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={gid('zloteBg')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fbbf24" />
              <stop offset="55%" stopColor="#d97706" />
              <stop offset="100%" stopColor="#92400e" />
            </linearGradient>
          </defs>
          <rect width="100" height="100" fill={`url(#${gid('zloteBg')})`} />
          <circle cx="50" cy="50" r="41" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2.5" />
          <text
            x="50"
            y="45"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="900"
            fontSize="22"
            letterSpacing="0.5"
            fill="#ffffff"
          >
            ZŁOTE
          </text>
          <text
            x="50"
            y="67"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="800"
            fontSize="14"
            letterSpacing="0.8"
            fill="#fef3c7"
          >
            PRZEBOJE
          </text>
        </svg>
      );

    case 'tok-fm':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={gid('tokBg')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#2563eb" />
              <stop offset="100%" stopColor="#1e3a8a" />
            </linearGradient>
          </defs>
          <rect width="100" height="100" fill={`url(#${gid('tokBg')})`} />
          <path d="M16 74 L30 74 L22 86 Z" fill="#38bdf8" />
          <rect x="12" y="16" width="76" height="58" rx="8" fill="rgba(255,255,255,0.14)" />
          <text
            x="50"
            y="48"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="900"
            fontSize="30"
            letterSpacing="1"
            fill="#ffffff"
          >
            TOK
          </text>
          <text
            x="50"
            y="66"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="800"
            fontSize="16"
            letterSpacing="3"
            fill="#7dd3fc"
          >
            FM
          </text>
        </svg>
      );

    case 'vox-fm':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={gid('voxBg')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0284c7" />
              <stop offset="100%" stopColor="#0f766e" />
            </linearGradient>
          </defs>
          <rect width="100" height="100" fill={`url(#${gid('voxBg')})`} />
          <text
            x="50"
            y="53"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="900"
            fontSize="34"
            letterSpacing="0.5"
            fill="#ffffff"
          >
            VOX
          </text>
          <rect x="28" y="62" width="44" height="22" rx="4" fill="#facc15" />
          <text
            x="50"
            y="78"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="900"
            fontSize="15"
            letterSpacing="2"
            fill="#0f172a"
          >
            FM
          </text>
        </svg>
      );

    case 'eska-rock':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
          <rect width="100" height="100" fill="#18181b" />
          <polygon points="0,62 100,48 100,100 0,100" fill="#ea580c" />
          <text
            x="50"
            y="43"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="900"
            fontSize="28"
            fontStyle="italic"
            fill="#fb923c"
          >
            ESKA
          </text>
          <text
            x="50"
            y="84"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="900"
            fontSize="24"
            letterSpacing="2"
            fill="#ffffff"
          >
            ROCK
          </text>
        </svg>
      );

    case 'rmf-classic':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={gid('classicBg')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#881337" />
              <stop offset="100%" stopColor="#450a0a" />
            </linearGradient>
          </defs>
          <rect width="100" height="100" fill={`url(#${gid('classicBg')})`} />
          <rect x="8" y="8" width="84" height="84" fill="none" stroke="#eab308" strokeWidth="2" />
          <text
            x="50"
            y="46"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="900"
            fontSize="28"
            letterSpacing="1"
            fill="#fde047"
          >
            RMF
          </text>
          <text
            x="50"
            y="71"
            textAnchor="middle"
            fontFamily="Georgia, serif"
            fontStyle="italic"
            fontWeight="700"
            fontSize="20"
            fill="#ffffff"
          >
            Classic
          </text>
        </svg>
      );

    case 'meloradio':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={gid('meloBg')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ec4899" />
              <stop offset="100%" stopColor="#9d174d" />
            </linearGradient>
          </defs>
          <rect width="100" height="100" fill={`url(#${gid('meloBg')})`} />
          <path
            d="M14 70 Q32 54 50 70 T86 70"
            fill="none"
            stroke="rgba(255,255,255,0.45)"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <text
            x="50"
            y="48"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="900"
            fontSize="26"
            letterSpacing="0.5"
            fill="#ffffff"
          >
            MELO
          </text>
          <text
            x="50"
            y="86"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="700"
            fontSize="12"
            letterSpacing="2.5"
            fill="#fbcfe8"
          >
            RADIO
          </text>
        </svg>
      );

    case 'chillizet':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
          <rect width="100" height="100" fill="#1c1917" />
          <circle cx="80" cy="20" r="10" fill="#dc2626" />
          <text
            x="50"
            y="50"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="300"
            fontSize="24"
            letterSpacing="0.5"
            fill="#f5f5f4"
          >
            Chilli
          </text>
          <text
            x="50"
            y="77"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="900"
            fontSize="26"
            letterSpacing="2"
            fill="#ef4444"
          >
            ZET
          </text>
        </svg>
      );

    case 'radio-plus':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={gid('plusBg')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#3b82f6" />
              <stop offset="100%" stopColor="#1d4ed8" />
            </linearGradient>
          </defs>
          <rect width="100" height="100" fill={`url(#${gid('plusBg')})`} />
          <rect x="42" y="14" width="16" height="36" fill="#fde047" />
          <rect x="32" y="24" width="36" height="16" fill="#fde047" />
          <text
            x="50"
            y="78"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="900"
            fontSize="24"
            letterSpacing="1.5"
            fill="#ffffff"
          >
            PLUS
          </text>
        </svg>
      );

    case 'rock-radio':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={gid('rockBg')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#7c2d12" />
              <stop offset="100%" stopColor="#1c1917" />
            </linearGradient>
          </defs>
          <rect width="100" height="100" fill={`url(#${gid('rockBg')})`} />
          <rect x="8" y="8" width="84" height="84" fill="none" stroke="#f59e0b" strokeWidth="3" />
          <text
            x="50"
            y="50"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="900"
            fontSize="28"
            letterSpacing="1"
            fill="#fbbf24"
          >
            ROCK
          </text>
          <text
            x="50"
            y="75"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="800"
            fontSize="16"
            letterSpacing="2.5"
            fill="#ffffff"
          >
            RADIO
          </text>
        </svg>
      );

    case 'radio-pogoda':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={gid('pogodaBg')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#0369a1" />
            </linearGradient>
          </defs>
          <rect width="100" height="100" fill={`url(#${gid('pogodaBg')})`} />
          <circle cx="50" cy="33" r="15" fill="#fde047" />
          <text
            x="50"
            y="68"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="900"
            fontSize="17"
            letterSpacing="0.6"
            fill="#ffffff"
          >
            POGODA
          </text>
          <text
            x="50"
            y="84"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="700"
            fontSize="10"
            letterSpacing="2"
            fill="#e0f2fe"
          >
            RADIO
          </text>
        </svg>
      );

    case 'rmf-24':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
          <rect width="100" height="100" fill="#1e3a8a" />
          <rect x="0" y="54" width="100" height="46" fill="#dc2626" />
          <text
            x="50"
            y="42"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="900"
            fontSize="30"
            letterSpacing="-0.5"
            fill="#ffffff"
          >
            RMF
          </text>
          <text
            x="50"
            y="87"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="900"
            fontSize="34"
            letterSpacing="1"
            fill="#ffffff"
          >
            24
          </text>
        </svg>
      );

    default: {
      const accent = station.accentColor || '#105dab';
      const monogram = buildStationMonogram(station.shortName || station.name || 'FM');
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={gid('customBg')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={accent} />
              <stop offset="100%" stopColor="#0b1220" />
            </linearGradient>
          </defs>
          <rect width="100" height="100" fill={`url(#${gid('customBg')})`} />
          <circle
            cx="50"
            cy="50"
            r="41"
            fill="none"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="2.5"
          />
          <text
            x="50"
            y="55"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="900"
            fontSize={monogram.length >= 3 ? '28' : '34'}
            letterSpacing="0.5"
            fill="#ffffff"
          >
            {monogram}
          </text>
          <text
            x="50"
            y="78"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="700"
            fontSize="10"
            letterSpacing="2.2"
            fill="rgba(255,255,255,0.75)"
          >
            RADIO
          </text>
        </svg>
      );
    }
    }
  })();

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {fallbackSvg}
      {resolvedLogoUrl && !imgFailed && (
        <img
          key={resolvedLogoUrl}
          ref={imgRef}
          src={resolvedLogoUrl}
          alt={alt ?? station.name}
          referrerPolicy="no-referrer"
          decoding="async"
          onLoad={() => setImgLoaded(true)}
          onError={() => setImgFailed(true)}
          className={`absolute inset-0 w-full h-full object-cover bg-white transition-opacity duration-150 ${
            imgLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </div>
  );
};
