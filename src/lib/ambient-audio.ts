export type SoundscapeProfile =
  | "coast_wind"
  | "steady_rain"
  | "warm_drone"
  | "library";

export interface SoundscapeMeta {
  id: SoundscapeProfile;
  label: string;
  desc: string;
}

export const SOUNDSCAPE_PROFILES: readonly SoundscapeMeta[] = [
  {
    id: "coast_wind",
    label: "Uruguayan Coast Wind",
    desc: "Soft oceanic breeze with slow tidal swells.",
  },
  {
    id: "steady_rain",
    label: "Steady Rain",
    desc: "Warm, filtered rainfall masking distracting noise.",
  },
  {
    id: "warm_drone",
    label: "Warm Drone",
    desc: "Grounding low harmonic sanctuary pad.",
  },
  {
    id: "library",
    label: "Quiet Library",
    desc: "Gentle room warmth and subtle paper stillness.",
  },
];

class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private cleanupNodes: Array<() => void> = [];
  private activeProfile: SoundscapeProfile | null = null;
  private volume = 0.35;
  private listeners = new Set<() => void>();

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    this.listeners.forEach((fn) => fn());
  }

  isPlaying(): boolean {
    return this.activeProfile !== null;
  }

  getActiveProfile(): SoundscapeProfile | null {
    return this.activeProfile;
  }

  getVolume(): number {
    return this.volume;
  }

  setVolume(val: number): void {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.45, this.ctx.currentTime, 0.12);
    }
    this.notify();
  }

  start(profile: SoundscapeProfile): boolean {
    this.stopInternal();
    if (typeof window === "undefined") {
      this.notify();
      return false;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) {
      this.activeProfile = profile;
      this.notify();
      return false;
    }

    try {
      const ctx = new AudioCtx();
      if (ctx.state === "suspended") {
        void ctx.resume();
      }
      const master = ctx.createGain();
      master.gain.value = this.volume * 0.45;
      master.connect(ctx.destination);

      this.ctx = ctx;
      this.masterGain = master;
      this.activeProfile = profile;

      if (profile === "warm_drone") {
        this.buildWarmDrone(ctx, master);
      } else {
        this.buildFilteredNoise(ctx, master, profile);
      }
      this.notify();
      return true;
    } catch {
      // Headless/restricted audio context — maintain logical playing state gracefully
      this.activeProfile = profile;
      this.notify();
      return false;
    }
  }

  private stopInternal(): void {
    for (const clean of this.cleanupNodes) {
      try {
        clean();
      } catch {
        // ignore cleanup errors
      }
    }
    this.cleanupNodes = [];
    if (this.ctx) {
      try {
        void this.ctx.close();
      } catch {
        // ignore close errors
      }
    }
    this.ctx = null;
    this.masterGain = null;
    this.activeProfile = null;
  }

  stop(): void {
    this.stopInternal();
    this.notify();
  }

  private buildWarmDrone(ctx: AudioContext, dest: AudioNode) {
    const freqs = [110, 164.81, 220, 277.18];
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 380;
    filter.connect(dest);

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = idx % 2 === 0 ? "sine" : "triangle";
      osc.frequency.value = f;
      osc.detune.value = (idx - 1.5) * 4;
      oscGain.gain.value = 0.08 / freqs.length;
      osc.connect(oscGain);
      oscGain.connect(filter);
      osc.start();
      this.cleanupNodes.push(() => osc.stop());
    });
  }

  private buildFilteredNoise(
    ctx: AudioContext,
    dest: AudioNode,
    profile: Exclude<SoundscapeProfile, "warm_drone">
  ) {
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.05) * 0.35;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    if (profile === "coast_wind") {
      filter.type = "lowpass";
      filter.frequency.value = 460;
      filter.Q.value = 0.8;

      // Slow ocean swell LFO modulating filter cutoff
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.11;
      lfoGain.gain.value = 210;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
      this.cleanupNodes.push(() => lfo.stop());
    } else if (profile === "steady_rain") {
      filter.type = "bandpass";
      filter.frequency.value = 1150;
      filter.Q.value = 0.55;
    } else {
      // Quiet library warm room tone
      filter.type = "lowpass";
      filter.frequency.value = 260;
      filter.Q.value = 0.4;
    }

    const level = ctx.createGain();
    level.gain.value = profile === "library" ? 0.25 : 0.48;

    src.connect(filter);
    filter.connect(level);
    level.connect(dest);
    src.start();
    this.cleanupNodes.push(() => src.stop());
  }
}

export const ambientAudioEngine = new AmbientAudioEngine();
