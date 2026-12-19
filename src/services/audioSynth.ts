export type AmbientPreset = 'off' | 'rain' | 'brown' | 'synth' | 'theta';

class AmbientSynth {
  private ctx: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private stopFns: Array<() => void> = [];

  private ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.gainNode = this.ctx.createGain();
      this.gainNode.gain.value = 0.25;
      this.gainNode.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public setVolume(v: number) {
    if (this.gainNode) {
      this.gainNode.gain.value = Math.min(0.4, Math.max(0, v));
    }
  }

  public stop() {
    this.stopFns.forEach((fn) => {
      try { fn(); } catch {}
    });
    this.stopFns = [];
  }

  public play(preset: AmbientPreset) {
    this.stop();
    if (preset === 'off') return;
    this.ensureContext();
    const ctx = this.ctx!;
    const out = this.gainNode!;

    if (preset === 'rain' || preset === 'brown') {
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = preset === 'brown' ? (lastOut + 0.02 * white) / 1.02 : white * 0.5;
        lastOut = data[i];
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = preset === 'brown' ? 320 : 900;

      noise.connect(filter);
      filter.connect(out);
      noise.start();
      this.stopFns.push(() => noise.stop());
      return;
    }

    const baseFreq = preset === 'theta' ? 200 : 174;
    const secondFreq = preset === 'theta' ? 206 : 261.63;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sine';
    osc2.type = 'sine';
    osc1.frequency.value = baseFreq;
    osc2.frequency.value = secondFreq;
    osc1.connect(out);
    osc2.connect(out);
    osc1.start();
    osc2.start();
    this.stopFns.push(() => {
      osc1.stop();
      osc2.stop();
    });
  }
}

export const ambientSynth = new AmbientSynth();
