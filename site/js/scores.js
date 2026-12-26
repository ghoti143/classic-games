// High scores, kept in this browser with localStorage.
// saved.scores holds a list per game and level, best first: { n: name, s: score }.
// Games against the computer count wins, with one entry per name.
'use strict';
const Scores = {
  KEEP: 5, NAME_LENGTH: 10, saved: null,

  load() {
    const saved = { muted: false, music: undefined, level: {}, players: {}, scores: {}, names: [] };
    try { Object.assign(saved, JSON.parse(localStorage.getItem('classic-games') || '{}')); } catch (e) { /* unreadable: start fresh */ }
    // Anyone who had already turned the sound off should not be surprised by music.
    if (saved.music === undefined) saved.music = !saved.muted;
    // Scores from before there were names
    for (const key of Object.keys(saved.best || {})) if (!saved.scores[key]) saved.scores[key] = [{ n: '', s: saved.best[key] }];
    delete saved.best;
    return (this.saved = saved);
  },
  save() {
    try { localStorage.setItem('classic-games', JSON.stringify(this.saved)); } catch (e) { /* private window or full: play on */ }
  },

  list(game, level) { return this.saved.scores[game.id + ':' + level] || []; },
  /// Best score, or total wins; undefined when there is none yet.
  best(game, level) {
    const list = this.list(game, level);
    if (game.record === 'wins') return list.reduce((sum, e) => sum + e.s, 0);
    return list.length ? list[0].s : undefined;
  },

  /// Stores a finished game right away, without a name, so it is safe even if nobody types one.
  /// Returns the new entry, or null if it did not make the list.
  add(game, level, result) {
    const list = this.saved.scores[game.id + ':' + level] = this.list(game, level);
    if (game.record === 'wins') return result.win ? this.addWin(list, '') : null;
    const low = game.record === 'low';
    if (low ? !result.win : !(result.score > 0)) return null;
    const entry = { n: '', s: result.score };
    let at = list.findIndex(e => (low ? entry.s < e.s : entry.s > e.s));
    if (at < 0) at = list.length;   // a tie goes below the earlier score
    if (at >= this.KEEP) return null;
    list.splice(at, 0, entry);
    list.length = Math.min(list.length, this.KEEP);
    this.save();
    return entry;
  },
  addWin(list, name) {
    let entry = list.find(e => e.n === name);
    if (!entry) list.push(entry = { n: name, s: 0 });
    entry.s++;
    list.sort((a, b) => b.s - a.s);
    this.save();
    return entry;
  },

  /// Tidies a typed name; one already used wins, so "mia" and "Mia" are the same kid.
  clean(text) {
    const name = [...text.replace(/\s+/g, ' ').trim()].slice(0, this.NAME_LENGTH).join('').trim();
    return this.saved.names.find(n => n.toLowerCase() === name.toLowerCase()) || name;
  },
  /// Remembers a name, latest first
  know(name) { this.saved.names = [name, ...this.saved.names.filter(n => n !== name)].slice(0, 12); this.save(); },
  /// Puts a name on an entry from add(). Returns the entry to highlight.
  sign(game, level, entry, name) {
    this.know(name);
    if (game.record === 'wins') {
      const list = this.list(game, level);
      if (--entry.s <= 0) list.splice(list.indexOf(entry), 1);
      entry = this.addWin(list, name);
    } else entry.n = name;
    this.save();
    return entry;
  },
};

// Saved games, kept apart from the scores: { game id: [slot, …] }, newest first.
// A slot is { n: name, lv: level, p: players, d: what the game needs to carry on, what: 'Level 3', t: when }.
// There is one slot per name and game. Read fresh each time, as another tab may have saved too.
const Saves = {
  MAX: 8,
  all() { try { return JSON.parse(localStorage.getItem('classic-games-saves') || '{}') || {}; } catch (e) { return {}; } },
  list(id) { return this.all()[id] || []; },
  find(id, name) { return this.list(id).find(s => s.n === name); },
  write(id, list) {
    const all = this.all(); all[id] = list;
    try { localStorage.setItem('classic-games-saves', JSON.stringify(all)); return true; } catch (e) { return false; }
  },
  /// Returns false when the browser would not store it.
  put(id, slot) { return this.write(id, [slot, ...this.list(id).filter(s => s.n !== slot.n)]); },
  remove(id, name) { return this.write(id, this.list(id).filter(s => s.n !== name)); },
};
