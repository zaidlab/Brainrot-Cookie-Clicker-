import type {BackgroundThemeId, CookieStyleId} from '../../data';

interface CookiePreviewProps {
  styleId: CookieStyleId;
  className?: string;
}

export function CookiePreviewSvg({
  styleId,
  className = 'h-16 w-16',
}: CookiePreviewProps) {
  switch (styleId) {
    case 'classic_choc_chip':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="34" r="24" fill="#3B2114" opacity="0.22" />
          <circle cx="32" cy="32" r="24" fill="#DC964A" stroke="#4D2915" strokeWidth="2.5" />
          <circle cx="29" cy="29" r="19" fill="#E8AE68" opacity="0.65" />
          <circle cx="22" cy="24" r="4" fill="#3B1E10" />
          <circle cx="39" cy="22" r="3.5" fill="#3B1E10" />
          <circle cx="31" cy="34" r="4.2" fill="#3B1E10" />
          <circle cx="43" cy="37" r="3.6" fill="#3B1E10" />
          <circle cx="22" cy="41" r="3.5" fill="#3B1E10" />
          <circle cx="34" cy="45" r="2.8" fill="#B85D14" />
          <circle cx="28" cy="19" r="2.5" fill="#B85D14" />
        </svg>
      );

    case 'double_chocolate':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="34" r="24" fill="#1F0E08" opacity="0.28" />
          <circle cx="32" cy="32" r="24" fill="#522A1A" stroke="#241009" strokeWidth="2.5" />
          <circle cx="29" cy="29" r="19" fill="#6B3B26" opacity="0.55" />
          <circle cx="23" cy="24" r="3.8" fill="#231008" />
          <circle cx="40" cy="24" r="3.4" fill="#FFF6E5" />
          <circle cx="31" cy="34" r="4.2" fill="#231008" />
          <circle cx="21" cy="39" r="3.2" fill="#FFF6E5" />
          <circle cx="42" cy="38" r="3.8" fill="#231008" />
          <circle cx="33" cy="45" r="3" fill="#FFF6E5" />
        </svg>
      );

    case 'rainbow_sprinkle':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="34" r="24" fill="#5A331C" opacity="0.2" />
          <circle cx="32" cy="32" r="24" fill="#F2D49B" stroke="#7A4C22" strokeWidth="2.5" />
          <circle cx="29" cy="29" r="19" fill="#F9E5BD" opacity="0.7" />
          <rect x="18" y="21" width="8" height="3.2" rx="1.6" fill="#FF5D8F" transform="rotate(-25 22 22)" />
          <rect x="35" y="19" width="8" height="3.2" rx="1.6" fill="#38BDF8" transform="rotate(30 39 20)" />
          <rect x="27" y="30" width="8" height="3.2" rx="1.6" fill="#34D399" transform="rotate(15 31 31)" />
          <rect x="40" y="32" width="8" height="3.2" rx="1.6" fill="#FACC15" transform="rotate(-40 44 33)" />
          <rect x="17" y="37" width="8" height="3.2" rx="1.6" fill="#A78BFA" transform="rotate(42 21 38)" />
          <rect x="31" y="42" width="8" height="3.2" rx="1.6" fill="#FF6B35" transform="rotate(-18 35 43)" />
        </svg>
      );

    case 'strawberry_frosted':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="34" r="24" fill="#5A331C" opacity="0.2" />
          <circle cx="32" cy="32" r="24" fill="#E3B173" stroke="#6E3D1C" strokeWidth="2.5" />
          <path
            d="M32 13 C39 13 45 16 48 22 C51 28 50 36 46 42 C42 48 35 51 29 50 C22 49 16 44 15 37 C14 30 16 22 21 17 C24 14 28 13 32 13 Z"
            fill="#FF82AD"
            stroke="#C93E6E"
            strokeWidth="1.6"
          />
          <ellipse cx="26" cy="23" rx="6" ry="3" fill="#FFC4D8" opacity="0.7" transform="rotate(-24 26 23)" />
          <rect x="34" y="23" width="6.5" height="2.6" rx="1.3" fill="#FFF8EB" transform="rotate(24 37 24)" />
          <rect x="23" y="35" width="6.5" height="2.6" rx="1.3" fill="#FDE047" transform="rotate(-28 26 36)" />
          <rect x="36" y="36" width="6.5" height="2.6" rx="1.3" fill="#F43F5E" transform="rotate(40 39 37)" />
          <circle cx="30" cy="30" r="2.2" fill="#FFF9F0" />
          <circle cx="31" cy="43" r="2.2" fill="#FFF9F0" />
        </svg>
      );

    case 'vanilla_sugar':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="34" r="24" fill="#6E4731" opacity="0.18" />
          <circle cx="32" cy="32" r="24" fill="#F5DFAA" stroke="#8C6634" strokeWidth="2.5" />
          <circle cx="32" cy="32" r="18" fill="#FFF8E6" opacity="0.85" />
          <polygon points="24,20 26.5,24 24,28 21.5,24" fill="#FFFFFF" stroke="#E5C887" strokeWidth="0.9" />
          <polygon points="41,23 43.5,26.5 41,30 38.5,26.5" fill="#FFFFFF" stroke="#E5C887" strokeWidth="0.9" />
          <polygon points="31,32 34,36 31,40 28,36" fill="#FFFFFF" stroke="#E5C887" strokeWidth="0.9" />
          <polygon points="21,36 23,39 21,42 19,39" fill="#FFFFFF" stroke="#E5C887" strokeWidth="0.9" />
          <polygon points="42,38 44,41 42,44 40,41" fill="#FFFFFF" stroke="#E5C887" strokeWidth="0.9" />
        </svg>
      );

    case 'oreo_inspired':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="35" r="23" fill="#1C1412" />
          <circle cx="32" cy="33" r="23.5" fill="#FFFDF5" stroke="#2D201D" strokeWidth="1.5" />
          <circle cx="32" cy="30" r="22.5" fill="#2E211E" stroke="#170F0E" strokeWidth="2.2" />
          <circle cx="32" cy="30" r="17" fill="none" stroke="#59433D" strokeWidth="1.8" strokeDasharray="3 2.5" />
          <ellipse cx="32" cy="30" rx="8.5" ry="5.5" fill="none" stroke="#6B524B" strokeWidth="1.8" />
          <line x1="26" y1="30" x2="38" y2="30" stroke="#6B524B" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    case 'golden_cookie':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="34" r="24" fill="#6E4409" opacity="0.25" />
          <circle cx="32" cy="32" r="24" fill="#F5B922" stroke="#854D0E" strokeWidth="2.5" />
          <circle cx="29" cy="28" r="18" fill="#FDE68A" opacity="0.72" />
          <polygon
            points="32,20 35,28 43,28 36.5,33 39,41 32,36 25,41 27.5,33 21,28 29,28"
            fill="#FFFBEB"
            stroke="#B45309"
            strokeWidth="1.4"
          />
          <circle cx="20" cy="22" r="2.6" fill="#B45309" />
          <circle cx="44" cy="40" r="2.6" fill="#B45309" />
        </svg>
      );

    case 'brainrot_rizz':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="34" r="24" fill="#4C1D95" opacity="0.22" />
          <circle cx="32" cy="32" r="24" fill="#C4B5FD" stroke="#4C1D95" strokeWidth="2.5" />
          <path d="M12 28 Q26 12 46 22" fill="none" stroke="#F472B6" strokeWidth="6" strokeLinecap="round" opacity="0.75" />
          <path d="M14 40 Q32 52 50 36" fill="none" stroke="#38BDF8" strokeWidth="6" strokeLinecap="round" opacity="0.75" />
          <polygon
            points="24,20 26,25 31,25 27,28 28.5,33 24,30 19.5,33 21,28 17,25 22,25"
            fill="#FDE047"
            stroke="#4C1D95"
            strokeWidth="1.1"
          />
          <polygon
            points="41,31 43,35 47,35 44,38 45,42 41,39.5 37,42 38,38 35,35 39,35"
            fill="#34D399"
            stroke="#4C1D95"
            strokeWidth="1.1"
          />
          <circle cx="38" cy="21" r="2.6" fill="#FFF8EB" />
          <circle cx="24" cy="42" r="2.6" fill="#F472B6" />
        </svg>
      );
  }
}

interface BackgroundPreviewProps {
  themeId: BackgroundThemeId;
  className?: string;
}

export function BackgroundPreviewSvg({
  themeId,
  className = 'h-16 w-full',
}: BackgroundPreviewProps) {
  switch (themeId) {
    case 'cozy_bakery':
      return (
        <svg viewBox="0 0 120 64" className={className} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="120" height="64" fill="#F5DFC0" />
          <rect y="42" width="120" height="22" fill="#B67C49" />
          <rect y="40" width="120" height="4" fill="#8C582F" />
          <rect x="8" y="16" width="26" height="4" rx="2" fill="#8C582F" />
          <rect x="86" y="16" width="26" height="4" rx="2" fill="#8C582F" />
          <ellipse cx="20" cy="13" rx="6" ry="3.5" fill="#D48A42" />
          <rect x="94" y="7" width="8" height="9" rx="2" fill="#FFF8EC" />
          <path d="M40 0 L40 8 M34 14 L46 14 L43 8 L37 8 Z" fill="#D9A043" stroke="#8C582F" strokeWidth="1" />
          <circle cx="40" cy="16" r="2.6" fill="#FFF6D6" />
          <path d="M80 0 L80 8 M74 14 L86 14 L83 8 L77 8 Z" fill="#D9A043" stroke="#8C582F" strokeWidth="1" />
          <circle cx="80" cy="16" r="2.6" fill="#FFF6D6" />
        </svg>
      );

    case 'candyland':
      return (
        <svg viewBox="0 0 120 64" className={className} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="120" height="64" fill="#8FD4FF" />
          <ellipse cx="26" cy="14" rx="12" ry="6" fill="#FFFDF9" />
          <ellipse cx="92" cy="17" rx="13" ry="6" fill="#FFFDF9" />
          <path d="M0 46 Q35 30 70 44 T120 40 L120 64 L0 64 Z" fill="#FFA6CC" />
          <path d="M0 52 Q40 40 85 52 T120 50 L120 64 L0 64 Z" fill="#94E5B3" />
          <rect x="20" y="28" width="3" height="18" fill="#FFF8EB" />
          <circle cx="21.5" cy="25" r="7.5" fill="#FF5D8F" />
          <circle cx="21.5" cy="25" r="3.5" fill="none" stroke="#FFF8EB" strokeWidth="1.6" />
          <rect x="98" y="29" width="3" height="17" fill="#FFF8EB" />
          <circle cx="99.5" cy="26" r="7" fill="#38BDF8" />
          <circle cx="99.5" cy="26" r="3.2" fill="none" stroke="#FFF8EB" strokeWidth="1.6" />
        </svg>
      );

    case 'pastel_kitchen':
      return (
        <svg viewBox="0 0 120 64" className={className} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="120" height="64" fill="#FEF8EC" />
          <circle cx="60" cy="24" r="14" fill="#DDF6FF" stroke="#FFFFFF" strokeWidth="3" />
          <rect x="4" y="28" width="28" height="20" rx="2" fill="#A7E3C6" />
          <rect x="88" y="28" width="28" height="20" rx="2" fill="#A7E3C6" />
          <rect y="48" width="120" height="16" fill="#CFEFE0" />
          <rect x="0" y="48" width="20" height="16" fill="#FFFDF7" />
          <rect x="40" y="48" width="20" height="16" fill="#FFFDF7" />
          <rect x="80" y="48" width="20" height="16" fill="#FFFDF7" />
        </svg>
      );

    case 'chocolate_factory':
      return (
        <svg viewBox="0 0 120 64" className={className} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="120" height="64" fill="#4A2A1A" />
          <rect x="10" y="12" width="18" height="36" rx="4" fill="#9E542B" />
          <rect x="92" y="12" width="18" height="36" rx="4" fill="#9E542B" />
          <rect x="26" y="4" width="5" height="44" fill="#D4953A" />
          <rect x="89" y="4" width="5" height="44" fill="#D4953A" />
          <circle cx="28.5" cy="18" r="3.5" fill="#FFD584" />
          <circle cx="91.5" cy="18" r="3.5" fill="#FFD584" />
          <rect y="46" width="120" height="18" fill="#32160B" />
          <path d="M22 54 Q60 50 98 54" stroke="#6E3B23" strokeWidth="2" fill="none" />
        </svg>
      );

    case 'countryside':
      return (
        <svg viewBox="0 0 120 64" className={className} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="120" height="64" fill="#A9D8F2" />
          <rect y="28" width="120" height="36" fill="#FFE8BC" opacity="0.65" />
          <circle cx="96" cy="15" r="7.5" fill="#FFF4C2" />
          <path d="M0 44 Q40 32 82 44 T120 40 L120 64 L0 64 Z" fill="#A8CF70" />
          <path d="M0 52 Q50 42 120 52 L120 64 L0 64 Z" fill="#77B85B" />
          <rect x="19" y="34" width="4" height="14" fill="#8F5B34" />
          <circle cx="21" cy="30" r="8" fill="#4F9149" />
          <polygon points="86,44 90,26 96,26 100,44" fill="#F7EDD6" />
          <path d="M84 22 L102 32 M102 22 L84 32" stroke="#8F5B34" strokeWidth="2.2" />
        </svg>
      );

    case 'night_bakery':
      return (
        <svg viewBox="0 0 120 64" className={className} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="120" height="64" fill="#1C2447" />
          <circle cx="24" cy="15" r="6.5" fill="#FFF3CC" />
          <circle cx="52" cy="11" r="1.2" fill="#FFF8DC" />
          <circle cx="72" cy="17" r="1" fill="#FFF8DC" />
          <circle cx="98" cy="10" r="1.3" fill="#FFF8DC" />
          <rect x="8" y="26" width="24" height="26" fill="#3B446E" />
          <rect x="14" y="34" width="12" height="9" fill="#FFD67A" />
          <rect x="88" y="26" width="24" height="26" fill="#3B446E" />
          <rect x="94" y="34" width="12" height="9" fill="#FFD67A" />
          <rect y="50" width="120" height="14" fill="#262E4F" />
        </svg>
      );

    case 'retro_arcade':
      return (
        <svg viewBox="0 0 120 64" className={className} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="120" height="64" fill="#291D4D" />
          <circle cx="60" cy="36" r="14" fill="#FB7185" />
          <rect y="40" width="120" height="24" fill="#1A1236" />
          <line x1="0" y1="44" x2="120" y2="44" stroke="#EC4899" strokeWidth="1.2" />
          <line x1="0" y1="51" x2="120" y2="51" stroke="#EC4899" strokeWidth="1.2" />
          <line x1="0" y1="59" x2="120" y2="59" stroke="#EC4899" strokeWidth="1.2" />
          <line x1="30" y1="40" x2="8" y2="64" stroke="#38BDF8" strokeWidth="1" />
          <line x1="60" y1="40" x2="60" y2="64" stroke="#38BDF8" strokeWidth="1" />
          <line x1="90" y1="40" x2="112" y2="64" stroke="#38BDF8" strokeWidth="1" />
          <rect x="12" y="14" width="4" height="28" fill="#67E8F9" />
          <rect x="104" y="14" width="4" height="28" fill="#F472B6" />
        </svg>
      );

    case 'brainrot_world':
      return (
        <svg viewBox="0 0 120 64" className={className} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="120" height="64" fill="#CDBBF7" />
          <path d="M0 44 Q45 30 90 44 T120 42 L120 64 L0 64 Z" fill="#F9A8D4" />
          <path d="M0 52 Q45 42 120 50 L120 64 L0 64 Z" fill="#C4B5FD" />
          <rect x="46" y="24" width="5" height="22" fill="#E6AD67" />
          <rect x="69" y="24" width="5" height="22" fill="#E6AD67" />
          <rect x="44" y="20" width="32" height="6" rx="2" fill="#FFF6E5" />
          <circle cx="22" cy="20" r="6" fill="#A78BFA" stroke="#FFF8EB" strokeWidth="1.8" />
          <circle cx="98" cy="22" r="6" fill="#F472B6" stroke="#FFF8EB" strokeWidth="1.8" />
        </svg>
      );
  }
}
