import { Howl, Howler } from 'howler';
import { AMBIENCE, SFX } from './Synth';
import { renderMusic } from './Music';
import type { Settings } from '../save/Save';

/** Howler playback for the synthesised sounds: pooled effects, crossfading music and ambience. */
class AudioDirector {
  private sfx = new Map<string, Howl>(); private music = new Map<string, Promise<Howl>>(); private amb = new Map<string, Howl>();
  private vol = { music: 0.7, sfx: 0.85 };
  private track = ''; private playing: Howl | null = null; private ambId = ''; private ambPlaying: Howl | null = null;
  private last = new Map<string, number>();
  apply(s: Settings) { this.vol = { music: s.music, sfx: s.sfx }; Howler.volume(s.master); this.playing?.volume(s.music * 0.62); this.ambPlaying?.volume(s.sfx * 0.5); }

  /** Build all effects up front, a few per frame so the loading bar moves. */
  async load(onProgress: (k: number) => void) {
    const ids = Object.keys(SFX);
    for (let i = 0; i < ids.length; i++) { this.sfx.set(ids[i], new Howl({ src: [SFX[ids[i]]()], format: ['wav'], pool: 6 })); if (i % 5 === 4) { onProgress((i + 1) / ids.length); await new Promise((r) => setTimeout(r)); } }
  }
  play(id: string, vol = 1, rate = 1) {
    const h = this.sfx.get(id); if (!h) return;
    const now = performance.now(); if (now - (this.last.get(id) ?? 0) < 28) return; this.last.set(id, now);
    const n = h.play(); h.volume(vol * this.vol.sfx, n); h.rate(rate * (0.95 + Math.random() * 0.1), n);
  }
  prepare(id: string): Promise<Howl> {
    // Rendered music is large: keep the last few pieces and let older ones go.
    for (const k of [...this.music.keys()]) if (this.music.size > 6 && k !== id && k !== this.track) { const old = this.music.get(k)!; this.music.delete(k); void old.then((h) => { if (h !== this.playing) h.unload(); }); }
    let p = this.music.get(id);
    if (!p) this.music.set(id, (p = renderMusic(id).then((src) => new Howl({ src: [src], format: ['wav'], loop: true, volume: 0 }))));
    return p;
  }
  async setMusic(id: string, fade = 1400) {
    if (this.track === id) return; this.track = id;
    const old = this.playing; this.playing = null; if (old) { old.fade(old.volume(), 0, fade); setTimeout(() => { if (this.playing !== old) old.stop(); }, fade + 60); }
    if (!id) return;
    const h = await this.prepare(id); if (this.track !== id) return;
    this.playing = h; h.stop(); h.volume(0); h.play(); h.fade(0, this.vol.music * 0.62, fade);
  }
  setAmbience(id: string) {
    if (this.ambId === id) return; this.ambId = id;
    const old = this.ambPlaying; if (old) { old.fade(old.volume(), 0, 900); setTimeout(() => { if (this.ambPlaying !== old) old.stop(); }, 950); }
    this.ambPlaying = null; if (!id) return;
    let h = this.amb.get(id); if (!h) this.amb.set(id, (h = new Howl({ src: [AMBIENCE[id]()], format: ['wav'], loop: true, volume: 0 })));
    this.ambPlaying = h; h.stop(); h.play(); h.fade(0, this.vol.sfx * 0.5, 900);
  }
}
export const audio = new AudioDirector();
