export interface AudioAssetEntry {
  readonly id: string;
  readonly source: 'procedural' | 'file';
  readonly category: 'sfx' | 'ui' | 'music';
  readonly description: string;
}

export const AUDIO_ASSETS: Readonly<Record<string, AudioAssetEntry>> = {
  sfx_cookie_crunch: {
    id: 'sfx_cookie_crunch',
    source: 'procedural',
    category: 'sfx',
    description: 'Tactile cookie tap crunch sound.',
  },
  sfx_purchase_chime: {
    id: 'sfx_purchase_chime',
    source: 'procedural',
    category: 'ui',
    description: 'Ascending chime for building and upgrade purchases.',
  },
  sfx_golden_fanfare: {
    id: 'sfx_golden_fanfare',
    source: 'procedural',
    category: 'sfx',
    description: 'Bright four-note fanfare when claiming a Golden Cookie.',
  },
  sfx_achievement_ding: {
    id: 'sfx_achievement_ding',
    source: 'procedural',
    category: 'ui',
    description: 'Crisp two-note chime when unlocking an achievement.',
  },
};
