// Approved sources: Mixkit swords supplied by the owner, staff A/v2, wolf growl v4, other attacks v1.
export const COMBAT_SOUNDS = {
  'sword-light': { variants: 1, cue: .072, gain: .60 },
  'sword-heavy': { variants: 1, cue: .342, gain: .65 },
  'staff-light': { variants: 3, cue: .035, gain: .72 },
  'staff-heavy': { variants: 3, cue: .160, gain: .72 },
  'bow-quick': { variants: 3, cue: .035, gain: .80 },
  'bow-power': { variants: 3, cue: .240, gain: .80 },
  fireball: { variants: 3, cue: .100, gain: .75 },
  heatwave: { variants: 3, cue: .290, gain: .75 },
  dagger: { variants: 3, cue: .045, gain: .60 },
  bone: { variants: 3, cue: .075, gain: .65 },
  'chestnut-throw': { variants: 3, cue: .035, gain: .75 },
  'chestnut-hit': { variants: 3, cue: .015, gain: .65 },
  'wolf-growl': { variants: 3, cue: 0, gain: .65 },
  'wolf-leap': { variants: 3, cue: .025, gain: .65 },
  'wolf-bite': { variants: 3, cue: .025, gain: .65 },
  // Made by the game itself (audio/syntezaWalki.ts; owner, 20 Nov 2026), until recorded ones replace them.
  'hit-blade': { variants: 3, cue: 0, gain: .55, synth: true },
  'hit-blunt': { variants: 3, cue: 0, gain: .6, synth: true },
  'hit-arrow': { variants: 3, cue: 0, gain: .55, synth: true },
  'hit-magic': { variants: 3, cue: 0, gain: .45, synth: true },
  'hit-heavy': { variants: 2, cue: 0, gain: .6, synth: true },
  'hit-wall': { variants: 2, cue: 0, gain: .4, synth: true },
  'death-zwierze': { variants: 2, cue: 0, gain: .5, synth: true },
  'death-czlowiek': { variants: 2, cue: 0, gain: .5, synth: true },
  'death-kosci': { variants: 2, cue: 0, gain: .5, synth: true },
  'death-magia': { variants: 2, cue: 0, gain: .45, synth: true },
  'death-metal': { variants: 2, cue: 0, gain: .45, synth: true },
  'krok-twardy': { variants: 3, cue: 0, gain: .16, synth: true },
  'krok-miekki': { variants: 3, cue: 0, gain: .18, synth: true },
  'krok-trawa': { variants: 3, cue: 0, gain: .1, synth: true },
  'krok-piasek': { variants: 3, cue: 0, gain: .16, synth: true },
  'krok-bloto': { variants: 3, cue: 0, gain: .18, synth: true },
  'krok-ziemia': { variants: 3, cue: 0, gain: .15, synth: true },
} as const;
export type CombatSound = keyof typeof COMBAT_SOUNDS;
export const meleeSound = (weapon: string | null | undefined, strong: boolean): CombatSound =>
  `${!weapon || weapon === 'kijek' ? 'staff' : 'sword'}-${strong ? 'heavy' : 'light'}`;
export const shotSound = (skill: 'luk' | 'magia', strong: boolean): CombatSound =>
  skill === 'magia' ? (strong ? 'heatwave' : 'fireball') : (strong ? 'bow-power' : 'bow-quick');
export const enemyMeleeSound = (kind: string): CombatSound | undefined =>
  kind === 'szkielet' ? 'bone' : ['bandyta', 'herszt', 'wielki_herszt'].includes(kind) ? 'dagger' : undefined;

/** Place a sample's audible action at an animation event. Crop unavailable windup rather than play late. */
export function soundTiming(cue: number, eventMs: number) {
  return { delayMs: Math.max(0, eventMs - cue * 1000), offset: Math.max(0, cue - eventMs / 1000) };
}
