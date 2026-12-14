// One shared beat. The dancing and the music both read from here, so they stay in step.
export const BPM = 118;
const t0 = performance.now() / 1000;

export const seconds = () => performance.now() / 1000;
export const beat = (t = seconds()) => ((t - t0) * BPM) / 60;
export const timeOfStep = (step) => t0 + (step * 60) / BPM / 4; // 4 steps per beat
export const stepNow = () => Math.floor(beat() * 4);
