import type {GoldenCookieEffectDefinition} from './schemas';

export const GOLDEN_COOKIE_EFFECTS: readonly GoldenCookieEffectDefinition[] = [
  {
    type: 'frenzy',
    label: 'Frenzy! 7x CPS',
    weight: 45,
  },
  {
    type: 'lucky',
    label: 'Lucky! Cookie Windfall',
    weight: 35,
  },
  {
    type: 'click_frenzy',
    label: 'Click Frenzy! 77x Clicks',
    weight: 20,
  },
];
