// Synthesized Web Audio API holiday chimes for the Host broadcast screen

class HolidayAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(nextMuted: boolean) {
    this.muted = nextMuted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  isUnlocked(): boolean {
    return Boolean(this.ctx && this.ctx.state === 'running');
  }

  unlock(): boolean {
    const ctx = this.getContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    return true;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playTone(
    freq: number,
    startOffset: number,
    duration: number,
    gainPeak: number,
    type: OscillatorType = 'triangle'
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playPhaseChime() {
    // Crisp winter bell triad (G5 -> B5 -> D6)
    this.playTone(783.99, 0.0, 0.35, 0.055, 'sine');
    this.playTone(987.77, 0.08, 0.38, 0.05, 'triangle');
    this.playTone(1174.66, 0.16, 0.5, 0.055, 'sine');
  }

  playRevealChord() {
    // Warm golden reveal arpeggio (C5 -> E5 -> G5 -> C6)
    this.playTone(523.25, 0.0, 0.45, 0.05, 'triangle');
    this.playTone(659.25, 0.07, 0.45, 0.05, 'triangle');
    this.playTone(783.99, 0.14, 0.5, 0.055, 'sine');
    this.playTone(1046.5, 0.22, 0.65, 0.06, 'sine');
  }

  playCountdownTick() {
    this.playTone(880, 0, 0.09, 0.035, 'sine');
  }

  playCelebrationFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.51];
    notes.forEach((n, idx) => {
      this.playTone(n, idx * 0.11, 0.55, 0.055, idx % 2 === 0 ? 'triangle' : 'sine');
    });
  }
}

export const holidayAudio = new HolidayAudioEngine();
