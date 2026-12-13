import {GAME_CONFIG} from '../config/gameConfig';

export function playCookieCrunch(ctx: AudioContext): void {
  const now = ctx.currentTime;
  const variance = (Math.random() - 0.5) * 2 * GAME_CONFIG.audio.tapPitchVariance;
  const baseFreq = GAME_CONFIG.audio.tapBaseFrequencyHz * (1 + variance);

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(baseFreq, now);
  osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.45, now + 0.032);
  osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.65, now + 0.095);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(GAME_CONFIG.audio.masterVolume, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.11);
}

export function playPurchaseChime(ctx: AudioContext): void {
  const now = ctx.currentTime;
  const notes = [440, 554.37, 659.25];
  notes.forEach((freq, idx) => {
    const start = now + idx * 0.045;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(
      GAME_CONFIG.audio.masterVolume * 0.78,
      start + 0.01,
    );
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.2);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.21);
  });
}

export function playGoldenFanfare(ctx: AudioContext): void {
  const now = ctx.currentTime;
  const notes = [587.33, 739.99, 880, 1174.66];
  notes.forEach((freq, idx) => {
    const start = now + idx * 0.055;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(
      GAME_CONFIG.audio.masterVolume * 0.9,
      start + 0.012,
    );
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.3);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.32);
  });
}

export function playAchievementDing(ctx: AudioContext): void {
  const now = ctx.currentTime;
  const notes = [659.25, 987.77];
  notes.forEach((freq, idx) => {
    const start = now + idx * 0.07;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(
      GAME_CONFIG.audio.masterVolume * 0.72,
      start + 0.01,
    );
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.26);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.27);
  });
}
