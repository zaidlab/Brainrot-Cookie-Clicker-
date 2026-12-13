export interface ModelAssetEntry {
  readonly id: string;
  readonly source: 'procedural' | 'glb';
  readonly path?: string;
  readonly description: string;
}

export const MODEL_ASSETS: Readonly<Record<string, ModelAssetEntry>> = {
  hero_giant_cookie: {
    id: 'hero_giant_cookie',
    source: 'procedural',
    description:
      'Enormous sculpted chunky bakery-toy chocolate chip cookie with glossy chunks.',
  },
  prop_orbiting_cursor: {
    id: 'prop_orbiting_cursor',
    source: 'procedural',
    description: 'Stylized 3D pointer orbiting the giant cookie for Doomscroll Cursors.',
  },
  studio_crumb_plate: {
    id: 'studio_crumb_plate',
    source: 'procedural',
    description: 'Grounded studio shadow base beneath the giant cookie.',
  },
};
