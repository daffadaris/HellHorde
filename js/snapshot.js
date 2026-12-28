// A battle in the middle of a wave as text. Towers, shots and soldiers point at devils, so plain JSON would turn one devil into several.
const WORDS = { undefined, NaN: NaN, Infinity: Infinity, '-Infinity': -Infinity }; // what JSON has no word for

/** Writes plain objects, lists and Uint8Arrays as a list in which each comes once. `[3]` stands for the fourth of them, `['NaN']` for a word. */
export function freeze(root) {
  const all = [root];
  const ids = new Map([[root, 0]]);
  const put = (v) => {
    if (v === undefined || (typeof v === 'number' && !Number.isFinite(v))) return [String(v)];
    if (v === null || typeof v !== 'object') return v;
    if (!ids.has(v)) { ids.set(v, all.length); all.push(v); }
    return [ids.get(v)];
  };
  const texts = [];
  for (const o of all) { // grows while it runs
    texts.push(o instanceof Uint8Array ? o.join() : Array.isArray(o) ? o.map(put) : Object.fromEntries(Object.entries(o).map(([key, v]) => [key, put(v)])));
  }
  return JSON.stringify(texts);
}

/** The battle that `freeze` wrote. Throws when the text is something else. */
export function thaw(text) {
  const texts = JSON.parse(text);
  const all = texts.map((o) => (typeof o === 'string' ? Uint8Array.from(o.split(',')) : Array.isArray(o) ? [] : {}));
  const get = (v) => (!Array.isArray(v) ? v : typeof v[0] === 'number' ? all[v[0]] : WORDS[v[0]]);
  texts.forEach((o, i) => { if (typeof o !== 'string') for (const [key, v] of Object.entries(o)) all[i][key] = get(v); });
  return all[0];
}
