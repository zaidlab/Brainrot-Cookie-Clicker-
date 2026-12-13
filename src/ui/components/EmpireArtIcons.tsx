import type {BakeryLogoId} from '../../data';

export function BakeryLogoSvg({
  logoId,
  className = 'h-9 w-9',
}: {
  logoId: BakeryLogoId;
  className?: string;
}) {
  switch (logoId) {
    case 'crown_whisk':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <circle cx="24" cy="24" r="21" fill="#FFF0B8" stroke="#3B2114" strokeWidth="3" />
          <path
            d="M11 26L14 14L20 20L24 11L28 20L34 14L37 26H11Z"
            fill="#FFC83D"
            stroke="#3B2114"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <rect x="13" y="26" width="22" height="6" rx="2.5" fill="#FF5A79" stroke="#3B2114" strokeWidth="2.6" />
          <circle cx="24" cy="36" r="2.2" fill="#3B2114" />
        </svg>
      );
    case 'oven_flame':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <circle cx="24" cy="24" r="21" fill="#FFE0C2" stroke="#3B2114" strokeWidth="3" />
          <path
            d="M24 9C24 9 35 17 35 27C35 33.1 30.1 38 24 38C17.9 38 13 33.1 13 27C13 22.4 16 18.2 18.5 15.8C18.5 19 20.5 20.5 20.5 20.5C20.5 15 24 9 24 9Z"
            fill="#FF5A43"
            stroke="#3B2114"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path
            d="M24 21C24 21 29 25 29 29.5C29 32.3 26.8 34.5 24 34.5C21.2 34.5 19 32.3 19 29.5C19 26.8 21.8 23.2 24 21Z"
            fill="#FFD447"
            stroke="#3B2114"
            strokeWidth="2"
          />
        </svg>
      );
    case 'donut_blimp':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <circle cx="24" cy="24" r="21" fill="#D5F1FF" stroke="#3B2114" strokeWidth="3" />
          <circle cx="24" cy="21" r="11" fill="#F2B45A" stroke="#3B2114" strokeWidth="2.6" />
          <path d="M14 19C16 13 32 13 34 19C31 22 27 19 24 21C21 19 17 22 14 19Z" fill="#FF7EA3" stroke="#3B2114" strokeWidth="2" />
          <circle cx="24" cy="21" r="3.6" fill="#D5F1FF" stroke="#3B2114" strokeWidth="2.2" />
          <rect x="20" y="34" width="8" height="4.5" rx="1.5" fill="#9E572C" stroke="#3B2114" strokeWidth="2" />
          <path d="M21 31L22 34M27 31L26 34" stroke="#3B2114" strokeWidth="2" />
        </svg>
      );
    case 'crumb_gremlin':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <circle cx="24" cy="24" r="21" fill="#D6F7E8" stroke="#3B2114" strokeWidth="3" />
          <circle cx="24" cy="26" r="12" fill="#E39741" stroke="#3B2114" strokeWidth="2.8" />
          <path d="M16 17L19 10L23 15H25L29 10L32 17" fill="#FFF8EB" stroke="#3B2114" strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="19.5" cy="25" r="3.2" fill="#FFFFFF" stroke="#3B2114" strokeWidth="2" />
          <circle cx="28.5" cy="25" r="3.2" fill="#FFFFFF" stroke="#3B2114" strokeWidth="2" />
          <circle cx="20.2" cy="25" r="1.4" fill="#3B2114" />
          <circle cx="29.2" cy="25" r="1.4" fill="#3B2114" />
          <path d="M20 31C22 33 26 33 28 31" stroke="#3B2114" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'sugar_star':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <circle cx="24" cy="24" r="21" fill="#EDE4FF" stroke="#3B2114" strokeWidth="3" />
          <path
            d="M24 8L28.5 18L39.5 19.3L31.2 26.8L33.5 37.8L24 32.3L14.5 37.8L16.8 26.8L8.5 19.3L19.5 18L24 8Z"
            fill="#FFC83D"
            stroke="#3B2114"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <circle cx="24" cy="24" r="3.5" fill="#FFF8EB" stroke="#3B2114" strokeWidth="2" />
        </svg>
      );
    case 'aura_crown':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <circle cx="24" cy="24" r="21" fill="#FFF2B2" stroke="#3B2114" strokeWidth="3" />
          <ellipse cx="24" cy="14" rx="11" ry="4" fill="none" stroke="#B86E00" strokeWidth="3" />
          <circle cx="24" cy="27" r="10.5" fill="#F2B45A" stroke="#3B2114" strokeWidth="2.6" />
          <circle cx="20" cy="25" r="2" fill="#4A2512" />
          <circle cx="28" cy="24" r="2" fill="#4A2512" />
          <circle cx="24" cy="31" r="2.2" fill="#4A2512" />
        </svg>
      );
    case 'certified_goat':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <circle cx="24" cy="24" r="21" fill="#EDE4FF" stroke="#3B2114" strokeWidth="3" />
          <path d="M15 17C12 12 16 9 20 13" stroke="#3B2114" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M33 17C36 12 32 9 28 13" stroke="#3B2114" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M15 18H33L30 33C29 36 19 36 18 33L15 18Z" fill="#FFF8EB" stroke="#3B2114" strokeWidth="2.6" strokeLinejoin="round" />
          <circle cx="20.5" cy="24" r="1.8" fill="#3B2114" />
          <circle cx="27.5" cy="24" r="1.8" fill="#3B2114" />
          <path d="M21 30H27" stroke="#5A318C" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case 'golden_cookie':
    default:
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <circle cx="24" cy="24" r="21" fill="#FFE0E6" stroke="#3B2114" strokeWidth="3" />
          <circle cx="24" cy="24" r="14" fill="#F2B45A" stroke="#3B2114" strokeWidth="2.8" />
          <circle cx="19" cy="21" r="2.6" fill="#4A2512" />
          <circle cx="28" cy="19" r="2.2" fill="#4A2512" />
          <circle cx="29" cy="28" r="2.8" fill="#4A2512" />
          <circle cx="20" cy="30" r="2.2" fill="#4A2512" />
        </svg>
      );
  }
}

export function EmpireHQButtonSvg({className = 'h-6 w-6'}: {className?: string}) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <path d="M8 22L24 8L40 22V41H8V22Z" fill="#FFF3D6" stroke="#3B2114" strokeWidth="3" strokeLinejoin="round" />
      <path d="M6 22L24 7L42 22H6Z" fill="#CC2E4B" stroke="#3B2114" strokeWidth="3" strokeLinejoin="round" />
      <rect x="19" y="28" width="10" height="13" rx="2.5" fill="#9E572C" stroke="#3B2114" strokeWidth="2.6" />
      <circle cx="24" cy="18" r="4" fill="#FFC83D" stroke="#3B2114" strokeWidth="2.2" />
    </svg>
  );
}

export function TownMapButtonSvg({className = 'h-6 w-6'}: {className?: string}) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <path
        d="M6 13L18 9L30 13L42 9V35L30 39L18 35L6 39V13Z"
        fill="#A6F0C6"
        stroke="#3B2114"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M18 9V35M30 13V39" stroke="#3B2114" strokeWidth="2.4" />
      <path
        d="M24 12C20.5 12 17.8 14.7 17.8 18.2C17.8 23 24 29 24 29C24 29 30.2 23 30.2 18.2C30.2 14.7 27.5 12 24 12Z"
        fill="#FF5A79"
        stroke="#3B2114"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle cx="24" cy="18.2" r="2.4" fill="#FFF8EB" />
    </svg>
  );
}

export function NewspaperSvg({className = 'h-5 w-5'}: {className?: string}) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <rect x="7" y="9" width="34" height="30" rx="4" fill="#FFF8EB" stroke="#3B2114" strokeWidth="3" />
      <rect x="12" y="14" width="24" height="6" rx="1.5" fill="#FFC83D" stroke="#3B2114" strokeWidth="2" />
      <rect x="12" y="24" width="10" height="10" rx="1.5" fill="#FF7EA3" stroke="#3B2114" strokeWidth="2" />
      <path d="M26 26H36M26 31H34" stroke="#3B2114" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

export function CashStackSvg({className = 'h-5 w-5'}: {className?: string}) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <rect x="6" y="13" width="36" height="22" rx="5" fill="#23B574" stroke="#3B2114" strokeWidth="3" />
      <rect x="11" y="17.5" width="26" height="13" rx="2.5" fill="#86EFAC" stroke="#3B2114" strokeWidth="2" />
      <circle cx="24" cy="24" r="4.5" fill="#FFC83D" stroke="#3B2114" strokeWidth="2.2" />
    </svg>
  );
}
