export interface AnimationAssetEntry {
  readonly id: string;
  readonly kind: 'spring' | 'procedural_clip' | 'skeletal';
  readonly description: string;
}

export const ANIMATION_ASSETS: Readonly<Record<string, AnimationAssetEntry>> = {
  anim_cookie_idle: {
    id: 'anim_cookie_idle',
    kind: 'procedural_clip',
    description: 'Gentle vertical hover bob and studio display sway.',
  },
  anim_cookie_tap_squash: {
    id: 'anim_cookie_tap_squash',
    kind: 'spring',
    description: 'Volume-preserving spring squash and directional tap tilt.',
  },
  anim_cursor_orbit: {
    id: 'anim_cursor_orbit',
    kind: 'procedural_clip',
    description: 'Sequential inward tap pulse along the orbiting cursor ring.',
  },
};
