import * as Speech from 'expo-speech';
import { chunkText, cleanForSpeech } from './text';

/** Plays a list of text chunks one after another with expo-speech. */
export class Narrator {
  chunks: string[] = [];
  index = 0;
  rate = 1;
  playing = false;
  private onChange: (n: Narrator) => void;
  private token = 0;

  constructor(onChange: (n: Narrator) => void) {
    this.onChange = onChange;
  }

  load(pages: string[], startChunk = 0) {
    this.stop();
    this.chunks = chunkText(cleanForSpeech(pages.join('\n\n')), Math.min(2800, Speech.maxSpeechInputLength || 2800));
    this.index = Math.min(startChunk, Math.max(0, this.chunks.length - 1));
    this.onChange(this);
  }

  play() {
    if (!this.chunks.length) return;
    this.playing = true;
    this.onChange(this);
    this.speak();
  }

  private speak() {
    const my = ++this.token;
    const text = this.chunks[this.index];
    if (!text) { this.playing = false; this.onChange(this); return; }
    Speech.speak(text, {
      rate: this.rate,
      onDone: () => {
        if (my !== this.token || !this.playing) return;
        if (this.index < this.chunks.length - 1) {
          this.index++;
          this.onChange(this);
          this.speak();
        } else {
          this.playing = false;
          this.onChange(this);
        }
      },
      onError: () => {
        if (my !== this.token) return;
        this.playing = false;
        this.onChange(this);
      },
    });
  }

  pause() {
    this.playing = false;
    this.token++;
    Speech.stop();
    this.onChange(this);
  }

  stop() { this.pause(); }

  seek(delta: number) {
    const was = this.playing;
    this.pause();
    this.index = Math.max(0, Math.min(this.chunks.length - 1, this.index + delta));
    this.onChange(this);
    if (was) this.play();
  }

  setRate(r: number) {
    const was = this.playing;
    this.pause();
    this.rate = r;
    if (was) this.play();
    else this.onChange(this);
  }
}
