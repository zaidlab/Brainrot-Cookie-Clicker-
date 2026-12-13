export interface TextureAssetEntry {
  readonly id: string;
  readonly source: 'procedural' | 'file';
  readonly colorSpace: 'srgb' | 'linear';
  readonly description: string;
}

export const TEXTURE_ASSETS: Readonly<Record<string, TextureAssetEntry>> = {
  tex_cookie_dough_albedo: {
    id: 'tex_cookie_dough_albedo',
    source: 'procedural',
    colorSpace: 'srgb',
    description: 'Golden-brown baked cookie dough albedo with toasted crust edge.',
  },
  tex_cookie_dough_bump: {
    id: 'tex_cookie_dough_bump',
    source: 'procedural',
    colorSpace: 'linear',
    description: 'Baked dough pores and subtle crackle relief map.',
  },
  tex_contact_shadow: {
    id: 'tex_contact_shadow',
    source: 'procedural',
    colorSpace: 'linear',
    description: 'Warm radial ground contact shadow beneath the giant cookie.',
  },
};
