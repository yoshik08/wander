// STUB
import type { AudioEngine } from '../contracts.ts';
export function createAudio(): AudioEngine {
  return { unlock() {}, event() {}, frame() {}, reset() {}, ui() {}, setVolume() {}, setMuted() {}, resetPeak() {},
    stats: () => ({ state: 'none', peakPreClip: 0, peakOut: 0, rms: 0, finite: true, voices: 0, voicesMax: 0 }) };
}
