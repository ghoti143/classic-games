// Background music: short original tunes, written as text and played by the synth below.
// Each tune has four-bar sections (A, B, C) played in the order A B A C, over and over.
// Melody: eight steps per bar; a note name starts a note, '-' holds it, '.' is silence.
'use strict';
const TUNES = {
  menu: { bpm: 112, wave: 'triangle', vol: 0.05, bass: 'bounce',
    A: ['C Am F G', 'E5 . G5 . C6 - G5 . | E5 . A5 . C6 - A5 . | F5 . A5 . C6 - A5 . | G5 . B5 . D6 - - .'],
    B: ['F G Em Am', 'A5 - G5 F5 A5 - C6 . | B5 - A5 G5 B5 - D6 . | G5 - E5 . B5 - G5 . | A5 - - . E5 . A5 .'],
    C: ['F G C C', 'A5 . C6 . A5 - F5 . | G5 . B5 . G5 - D5 . | E5 . G5 . E5 . D5 . | C5 - - - . . . .'] },
  action: { bpm: 138, wave: 'square', vol: 0.016, bass: 'drive',
    A: ['Am F G Em', 'A4 . A4 C5 E5 - D5 C5 | F4 . A4 C5 F5 - E5 C5 | G4 . B4 D5 G5 - F5 D5 | E5 - D5 B4 G4 - B4 .'],
    B: ['F G Am Am', 'C5 . F5 . A5 - G5 F5 | D5 . G5 . B5 - A5 G5 | E5 . A5 . C6 - B5 A5 | A5 - E5 - C5 - A4 .'],
    C: ['Dm Am E Am', 'F5 - D5 . A4 . D5 . | E5 - C5 . A4 . C5 . | B4 . E5 . G#5 - E5 . | A5 - - . A4 . . .'] },
  space: { bpm: 104, wave: 'square', vol: 0.013, bass: 'drive',
    A: ['Dm Bb C Am', 'D5 - - - A5 - - - | F5 - - - D5 - - - | E5 - - - G5 - - - | E5 - - - C5 - - -'],
    B: ['Bb C Dm Dm', 'F5 - - G5 F5 - D5 - | G5 - - A5 G5 - E5 - | A5 - - - F5 - D5 - | D5 - - - - - . .'],
    C: ['Gm Dm A Dm', 'Bb5 - - A5 G5 - D5 - | A5 - - G5 F5 - D5 - | E5 - - - C#5 - E5 - | D5 - - - - - . .'] },
  playful: { bpm: 126, wave: 'triangle', vol: 0.05, bass: 'bounce',
    A: ['G C D G', 'G5 . B5 . D6 . B5 . | C6 . G5 . E5 . G5 . | A5 . F#5 . D5 . F#5 . | G5 . B5 . G5 - . .'],
    B: ['Em C Am D', 'E5 E5 . G5 B5 - G5 . | E5 E5 . G5 C6 - G5 . | E5 E5 . A5 C6 - A5 . | D5 . F#5 . A5 - . .'],
    C: ['C G D G', 'C6 - B5 . G5 . E5 . | B5 - A5 . G5 . D5 . | A5 - G5 . F#5 . D5 . | G5 - - . D5 . . .'] },
  calm: { bpm: 84, wave: 'triangle', vol: 0.045, bass: 'slow',
    A: ['F Dm Bb C', 'C5 - - - A5 - G5 - | F5 - - - D5 - - - | D5 - - - Bb5 - A5 - | G5 - - - E5 - - -'],
    B: ['Am Dm Gm C', 'E5 - - - C5 - E5 - | F5 - - - A5 - - - | Bb5 - - - G5 - D5 - | C5 - - - E5 - G5 -'],
    C: ['Bb C F F', 'D5 - F5 - Bb5 - - - | C5 - E5 - G5 - - - | A5 - - - F5 - - - | F5 - - - - - . .'] },
};

const Music = {
  on: true,
  name: null, out: null, step: 0, time: 0,

  /// "F#5" -> semitone number, where A4 is 69
  note(text) {
    const [, letter, sharp, octave] = /^([A-G])([#b]?)(\d)$/.exec(text);
    return { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[letter] + (sharp === '#' ? 1 : sharp === 'b' ? -1 : 0) + 12 * (+octave + 1);
  },
  /// Turns a tune into 128 steps, each a list of { n, len, wave, vol } to start then.
  compile(tune) {
    if (tune.steps) return tune.steps;
    const steps = [];
    for (const part of 'ABAC') {
      const chords = tune[part][0].split(' ');
      const cells = tune[part][1].split('|').map(bar => bar.trim().split(/\s+/));
      const flat = [].concat(...cells);
      flat.forEach((cell, i) => {
        const now = [], at = i % 8, chord = chords[Math.floor(i / 8)];
        if (cell !== '-' && cell !== '.') {
          let len = 1;
          while (flat[i + len] === '-') len++;
          now.push({ n: this.note(cell), len, wave: tune.wave, vol: tune.vol });
        }
        const minor = chord.endsWith('m'), root = this.note(chord.replace('m', '') + '2');
        const bass = (n, len) => now.push({ n, len, wave: 'triangle', vol: 0.07 });
        if (tune.bass === 'slow') {
          if (at === 0) bass(root, 7);
          now.push({ n: root + 24 + [0, 7, 12, minor ? 15 : 16, 12, 7, 12, 7][at], len: 1.5, wave: 'sine', vol: 0.02 });
        } else if (tune.bass === 'drive') bass(root + (at % 4 === 3 ? 12 : 0), 0.8);
        else if (at % 4 === 0) bass(root + (at ? 7 : 0), 1.5);
        else if (at % 4 === 2) for (const k of [0, minor ? 3 : 4, 7]) now.push({ n: root + 24 + k, len: 0.6, wave: 'triangle', vol: 0.014 });
        steps.push(now);
      });
    }
    return (tune.steps = steps);
  },
  playStep(ctx, out, tune, step, t) {
    const beat = 30 / tune.bpm;
    for (const { n, len, wave, vol } of this.compile(tune)[step]) {
      const osc = ctx.createOscillator(), gain = ctx.createGain(), end = t + len * beat * 0.95;
      osc.type = wave; osc.frequency.value = 440 * Math.pow(2, (n - 69) / 12);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(vol, t + 0.01);
      gain.gain.linearRampToValueAtTime(vol * 0.55, Math.max(t + 0.02, end - 0.04));
      gain.gain.linearRampToValueAtTime(0.0001, end);
      osc.connect(gain); gain.connect(out);
      osc.start(t); osc.stop(end + 0.01);
    }
    return beat;
  },

  /// Called often with the tune that should be playing now (or null); queues notes just ahead.
  sync(name) {
    const ctx = Sound.ctx;
    if (!this.on || !ctx || ctx.state !== 'running') name = null;
    if (name !== this.name || !name) this.stop();
    if (!name) return;
    if (!this.out) {
      if (name !== this.last) this.step = 0;   // the same tune carries on where it was
      this.name = this.last = name;
      this.out = ctx.createGain(); this.out.connect(ctx.destination);
      this.time = ctx.currentTime + 0.05;
    }
    if (this.time < ctx.currentTime) this.time = ctx.currentTime + 0.05;
    while (this.time < ctx.currentTime + 0.35) {
      this.time += this.playStep(ctx, this.out, TUNES[name], this.step, this.time);
      this.step = (this.step + 1) % 128;
    }
  },
  stop() {
    if (this.out) {
      const out = this.out, t = Sound.ctx.currentTime;
      out.gain.setValueAtTime(1, t); out.gain.linearRampToValueAtTime(0, t + 0.06);
      setTimeout(() => out.disconnect(), 600);
    }
    this.out = this.name = null;
  },
};
