import {useState} from 'react';
import type {BuildingDefinition, UpgradeCategory} from '../../data';

export function CookieEmblemSvg({className = 'h-10 w-10'}: {className?: string}) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <circle cx="32" cy="34" r="26" fill="#3B2114" />
      <circle cx="32" cy="31" r="25" fill="#E39741" stroke="#3B2114" strokeWidth="3.2" />
      <circle cx="32" cy="31" r="20" fill="#F2B45A" />
      <ellipse
        cx="23"
        cy="20"
        rx="7.5"
        ry="4"
        transform="rotate(-24 23 20)"
        fill="#FFF2C6"
        opacity="0.85"
      />
      <circle cx="22" cy="31" r="4.2" fill="#4A2512" />
      <circle cx="38" cy="23" r="3.6" fill="#4A2512" />
      <circle cx="43" cy="36" r="4.4" fill="#4A2512" />
      <circle cx="28" cy="43" r="3.8" fill="#4A2512" />
      <circle cx="33" cy="31" r="2.7" fill="#63331A" />
      <circle cx="20.8" cy="29.6" r="1.2" fill="#8C5232" />
      <circle cx="41.8" cy="34.6" r="1.2" fill="#8C5232" />
    </svg>
  );
}

export function NavBuildingsSvg({className = 'h-7 w-7'}: {className?: string}) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <rect x="8" y="20" width="32" height="22" rx="4" fill="#FFF3D6" stroke="#3B2114" strokeWidth="3" />
      <path d="M5 20L9 9H39L43 20H5Z" fill="#FF5A79" stroke="#3B2114" strokeWidth="3" strokeLinejoin="round" />
      <path d="M14 9V20M24 9V20M34 9V20" stroke="#FFF8EB" strokeWidth="3.5" />
      <path d="M5 20H43" stroke="#3B2114" strokeWidth="3" />
      <rect x="19" y="29" width="10" height="13" rx="2.5" fill="#9E572C" stroke="#3B2114" strokeWidth="2.6" />
      <circle cx="26.5" cy="35.5" r="1.4" fill="#FFC83D" />
      <rect x="11.5" y="25" width="5.5" height="6" rx="1.5" fill="#7AD4FF" stroke="#3B2114" strokeWidth="2" />
      <rect x="31" y="25" width="5.5" height="6" rx="1.5" fill="#7AD4FF" stroke="#3B2114" strokeWidth="2" />
    </svg>
  );
}

export function NavUpgradesSvg({className = 'h-7 w-7'}: {className?: string}) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <circle cx="24" cy="24" r="19" fill="#23B574" stroke="#3B2114" strokeWidth="3" />
      <path
        d="M27.5 8L13 26.5H23.5L20.5 40L35 21.5H24.5L27.5 8Z"
        fill="#FFD447"
        stroke="#3B2114"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function NavAwardsSvg({className = 'h-7 w-7'}: {className?: string}) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <path d="M16 28L12 43L20 39L24 44V28H16Z" fill="#FF5A79" stroke="#3B2114" strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M32 28L36 43L28 39L24 44V28H32Z" fill="#E03E5B" stroke="#3B2114" strokeWidth="2.6" strokeLinejoin="round" />
      <circle cx="24" cy="19" r="13" fill="#FFC83D" stroke="#3B2114" strokeWidth="3" />
      <path
        d="M24 11L26.6 16.2L32.3 17L28.1 21L29.1 26.6L24 23.9L18.9 26.6L19.9 21L15.7 17L21.4 16.2L24 11Z"
        fill="#FFF6CC"
        stroke="#3B2114"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function NavAscendSvg({className = 'h-7 w-7'}: {className?: string}) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <path
        d="M24 5L39 18L24 43L9 18L24 5Z"
        fill="#B68CFF"
        stroke="#3B2114"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M24 5L31 18L24 43L17 18L24 5Z" fill="#FFE066" stroke="#3B2114" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M9 18H39" stroke="#3B2114" strokeWidth="2.6" />
      <circle cx="11" cy="10" r="2.5" fill="#FFF8EB" stroke="#3B2114" strokeWidth="1.8" />
      <circle cx="38" cy="11" r="2" fill="#FFF8EB" stroke="#3B2114" strokeWidth="1.6" />
    </svg>
  );
}

export function GearToySvg({className = 'h-6 w-6'}: {className?: string}) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <path
        d="M20 6H28L30 12.2L35.8 9.6L41.2 15L38.6 20.8L44 23V31L37.8 33L40.4 38.8L35 44.2L29.2 41.6L27 46H19L17 39.8L11.2 42.4L5.8 37L8.4 31.2L4 29V21L10.2 19L7.6 13.2L13 7.8L18.8 10.4L20 6Z"
        fill="#FFC83D"
        stroke="#3B2114"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <circle cx="24" cy="26" r="7" fill="#FFF8EB" stroke="#3B2114" strokeWidth="3" />
    </svg>
  );
}

export function CloseToySvg({className = 'h-5 w-5'}: {className?: string}) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      <path
        d="M8 8L24 24M24 8L8 24"
        stroke="currentColor"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function DeluluTempleArtSvg() {
  return (
    <svg viewBox="0 0 96 96" className="h-full w-full" fill="none" aria-hidden="true">
      <rect width="96" height="96" fill="#FFE0B5" />
      <circle cx="48" cy="40" r="34" fill="#FFF3D1" />
      <path d="M16 78H80V86H16V78Z" fill="#C97A40" stroke="#3B2114" strokeWidth="3" />
      <path d="M22 70H74V78H22V70Z" fill="#E69A54" stroke="#3B2114" strokeWidth="3" />
      <rect x="27" y="42" width="9" height="28" fill="#FFF8EB" stroke="#3B2114" strokeWidth="3" />
      <rect x="60" y="42" width="9" height="28" fill="#FFF8EB" stroke="#3B2114" strokeWidth="3" />
      <rect x="43" y="46" width="10" height="24" rx="5" fill="#5C3118" stroke="#3B2114" strokeWidth="2.5" />
      <path d="M16 42L48 16L80 42H16Z" fill="#FF6E88" stroke="#3B2114" strokeWidth="3.2" strokeLinejoin="round" />
      <circle cx="48" cy="31" r="8" fill="#FFC83D" stroke="#3B2114" strokeWidth="2.8" />
      <circle cx="46" cy="30" r="1.6" fill="#4A2512" />
      <circle cx="51" cy="33" r="1.6" fill="#4A2512" />
      <path d="M48 8L50 13L55 15L50 17L48 22L46 17L41 15L46 13L48 8Z" fill="#FFF9D6" stroke="#3B2114" strokeWidth="1.8" />
    </svg>
  );
}

function MewingTowerArtSvg() {
  return (
    <svg viewBox="0 0 96 96" className="h-full w-full" fill="none" aria-hidden="true">
      <rect width="96" height="96" fill="#D9C7FF" />
      <circle cx="48" cy="48" r="36" fill="#EDE4FF" />
      <path d="M31 86L35 42H61L65 86H31Z" fill="#9A7CE8" stroke="#3B2114" strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M24 44L48 10L72 44H24Z" fill="#6D44C9" stroke="#3B2114" strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M33 34H63" stroke="#FFC83D" strokeWidth="4" strokeLinecap="round" />
      <rect x="42" y="54" width="12" height="16" rx="6" fill="#FFE169" stroke="#3B2114" strokeWidth="2.8" />
      <circle cx="24" cy="24" r="5" fill="#FFC83D" stroke="#3B2114" strokeWidth="2.2" />
      <circle cx="74" cy="26" r="4" fill="#FF7EA3" stroke="#3B2114" strokeWidth="2.2" />
      <path d="M74 62L76 67L81 69L76 71L74 76L72 71L67 69L72 67L74 62Z" fill="#FFF8EB" stroke="#3B2114" strokeWidth="1.8" />
    </svg>
  );
}

function GenericBuildingFallbackSvg({accentColor}: {accentColor: string}) {
  return (
    <svg viewBox="0 0 96 96" className="h-full w-full" fill="none" aria-hidden="true">
      <rect width="96" height="96" fill="#FFECC8" />
      <circle cx="48" cy="48" r="30" fill={accentColor} opacity="0.22" />
      <circle cx="48" cy="48" r="24" fill="#E39741" stroke="#3B2114" strokeWidth="3.5" />
      <circle cx="40" cy="43" r="4" fill="#4A2512" />
      <circle cx="56" cy="40" r="3.5" fill="#4A2512" />
      <circle cx="52" cy="56" r="4" fill="#4A2512" />
    </svg>
  );
}

export function BuildingArtThumbnail({building}: {building: BuildingDefinition}) {
  const [imgFailed, setImgFailed] = useState(false);

  const renderArt = () => {
    if (building.imageUrl && !imgFailed) {
      return (
        <img
          src={building.imageUrl}
          alt={building.name}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      );
    }
    if (building.id === 'delulu_temple') {
      return <DeluluTempleArtSvg />;
    }
    if (building.id === 'mewing_tower') {
      return <MewingTowerArtSvg />;
    }
    return <GenericBuildingFallbackSvg accentColor={building.accentColor} />;
  };

  return (
    <div className="h-15 w-15 shrink-0 overflow-hidden rounded-2xl border-[2.5px] border-[#3B2114] bg-[#F4E4C8] shadow-[0_2px_0_#3B2114]">
      {renderArt()}
    </div>
  );
}

export function UpgradeArtSvg({category}: {category: UpgradeCategory}) {
  if (category === 'click') {
    return (
      <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl border-[2.5px] border-[#3B2114] bg-[#FFE0E6] shadow-[0_2px_0_#3B2114]">
        <svg viewBox="0 0 48 48" className="h-9 w-9" fill="none" aria-hidden="true">
          <path
            d="M14 9L34 25L24.5 27.5L29 38L23 40.5L18.5 30L12 36V9Z"
            fill="#FF5A79"
            stroke="#3B2114"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <circle cx="34" cy="14" r="4" fill="#FFC83D" stroke="#3B2114" strokeWidth="2" />
        </svg>
      </div>
    );
  }

  if (category === 'building') {
    return (
      <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl border-[2.5px] border-[#3B2114] bg-[#D6F7E8] shadow-[0_2px_0_#3B2114]">
        <svg viewBox="0 0 48 48" className="h-9 w-9" fill="none" aria-hidden="true">
          <path
            d="M24 8L37 22H29V39H19V22H11L24 8Z"
            fill="#19B574"
            stroke="#3B2114"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <circle cx="36" cy="12" r="3.5" fill="#FFC83D" stroke="#3B2114" strokeWidth="2" />
        </svg>
      </div>
    );
  }

  return (
    <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl border-[2.5px] border-[#3B2114] bg-[#FFF0B8] shadow-[0_2px_0_#3B2114]">
      <svg viewBox="0 0 48 48" className="h-9 w-9" fill="none" aria-hidden="true">
        <path
          d="M24 7L28.5 17.5L40 19L31.5 26.8L33.8 38.5L24 32.8L14.2 38.5L16.5 26.8L8 19L19.5 17.5L24 7Z"
          fill="#FFC83D"
          stroke="#3B2114"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

export function AwardMedalSvg({unlocked}: {unlocked: boolean}) {
  return (
    <div
      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-[2.5px] border-[#3B2114] shadow-[0_2px_0_#3B2114] ${
        unlocked ? 'bg-[#FFF0B8]' : 'bg-[#EADBC2]'
      }`}
    >
      <svg viewBox="0 0 48 48" className="h-8 w-8" fill="none" aria-hidden="true">
        <path
          d="M16 28L12 42L20 38L24 43V28H16Z"
          fill={unlocked ? '#FF5A79' : '#BFA88B'}
          stroke="#3B2114"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M32 28L36 42L28 38L24 43V28H32Z"
          fill={unlocked ? '#D93855' : '#A99174'}
          stroke="#3B2114"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <circle
          cx="24"
          cy="19"
          r="12"
          fill={unlocked ? '#FFC83D' : '#D2BE9E'}
          stroke="#3B2114"
          strokeWidth="2.8"
        />
        {unlocked ? (
          <path
            d="M24 12L26.2 16.5L31 17.2L27.5 20.6L28.4 25.4L24 23.1L19.6 25.4L20.5 20.6L17 17.2L21.8 16.5L24 12Z"
            fill="#FFF9DB"
            stroke="#3B2114"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        ) : (
          <rect
            x="19.5"
            y="18"
            width="9"
            height="7"
            rx="1.8"
            fill="#8D755A"
            stroke="#3B2114"
            strokeWidth="2"
          />
        )}
      </svg>
    </div>
  );
}

export function AuraShardSvg({className = 'h-8 w-8'}: {className?: string}) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <path
        d="M24 4L40 18L24 44L8 18L24 4Z"
        fill="#FFC83D"
        stroke="#3B2114"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M24 4L31 18L24 44L17 18L24 4Z" fill="#FFF2A8" stroke="#3B2114" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M8 18H40" stroke="#3B2114" strokeWidth="2.4" />
    </svg>
  );
}
