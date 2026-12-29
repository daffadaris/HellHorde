// The big map: a flag at every battle, the stars won there, and the way to the tech tree.
import { MAPS } from './maps.js';
import { kingdom, worn } from './kingdom.js';
import { ENEMIES, castOf } from './data.js';
import { cel, ellipse, ink, line, shadow, shape } from './paint.js';
import { head, sign } from './icons.js';
import { paintLand } from './land.js';
import { life } from './life.js';
import { boat } from './props.js';
import { worldView } from './worldview.js';
import { EDGE, LAND, spotAt } from './realm.js';
import { canLearn, earned, isOpen, kitMax, left, nowKey, pack, rankIn, runKey, saveProgress } from './progress.js';
import { KIT, NODES } from './tech.js';
import { techTree } from './tree.js';
import { sound } from './sound.js';
import { thaw } from './snapshot.js';

const root = document.getElementById('land');
const NEXT = ['Win to earn the first star.', 'Two stars: the core never falls below half.', 'Three stars: the core is never hit and at most two buildings fall.', 'Hard trial: tougher devils, and the core can\'t be repaired.', 'Every star is won.'];

function savedRun(id) {
  try { return thaw(localStorage.getItem(nowKey(id))); } catch { /* it was not left in the middle of a wave */ }
  try {
    const run = JSON.parse(localStorage.getItem(runKey(id)));
    return run?.phase === 'build' && (run.wave > 1 || run.built.some(Boolean)) ? run : null;
  } catch { return null; }
}

function banner(g, won) { // the color of the kingdom where the battle is won, red where it waits
  shadow(g, 0, 15, 6, 2.4);
  line(g, [[0, -14], [0, 15]], 3.6);
  line(g, [[0, -14], [0, 15]], 1.9, '#c08a50');
  cel(g, shape([-9, -14], [9, -14], [9, 4], [0, 8.6], [-9, 4]), won ? worn('#3f86e0') : '#e8452e', 1.8, 1.1);
  line(g, [[-10.4, -14], [10.4, -14]], 4);
  line(g, [[-10.4, -14], [10.4, -14]], 2.2, '#ffc93c');
  if (won) ink(g, shape([-4.4, -9], [4.4, -9], [4.4, -3], [0, 2.6], [-4.4, -3]), '#dbe9ff', 0.8);
  else for (const s of [-1, 1]) { line(g, [[-4.6 * s, -9], [4.6 * s, 1.4]], 3); line(g, [[-4.6 * s, -9], [4.6 * s, 1.4]], 1.5, '#fff3e0'); }
  ink(g, ellipse(0, -16.4, 2), '#ffc93c', 0.8);
}

/** `el` and `icon` are the page's own helpers. `fight(id, { hard })` starts a battle, `resume(id)` goes on with a saved one, `menu` opens the menu over the map, `closed()` says that a land is not open yet, `nodePicture` and `nodeText` show a node of the tech tree. */
export function campaign({ el, icon, progress, nodePicture, nodeText, fight, resume, menu, closed }) {
  let chosen = null; // map id, 'tree' or null
  let far = false; // the whole world is shown, not this continent
  let ahead; // timer
  let packing = false; // the page where spells and towers are chosen is open, over the card of a battle
  let painted = '';
  let fresh = null; // the map won for the first time since the land was last seen
  let dropping = false; // the next flag has just been planted
  const canvas = el('canvas', { ariaHidden: 'true' });
  const moving = el('canvas', { ariaHidden: 'true' });
  const signs = (name, size) => icon(size, 10.4, (g) => sign(g, name));
  const tree = techTree({ el, signs, progress, nodePicture, nodeText, close: () => choose(null) });
  const total = () => `${earned(progress)}/${MAPS.length * 4}`;
  const world = worldView({ el, signs, progress, stars: total, enter: () => look(false), closed });
  const starsWon = (id) => progress.stars[id] + (progress.trials[id] ? 1 : 0);
  const starRow = (id, size) => el('span', { className: 'stars', role: 'img', ariaLabel: `${starsWon(id)} stars` },
    ...[1, 2, 3].map((n) => signs(progress.stars[id] >= n ? 'star' : 'nostar', size)),
    ...(progress.stars[id] === 3 ? [signs(progress.trials[id] ? 'trial' : 'nostar', size)] : []));

  function fit() {
    const k = Math.max(Math.min(innerWidth / LAND.w, innerHeight / LAND.h), innerWidth / (LAND.w + EDGE * 2), innerHeight / (LAND.h + EDGE * 2));
    return { k, ox: (innerWidth / k - LAND.w) / 2, oy: (innerHeight / k - LAND.h) / 2 };
  }
  const sharp = () => Math.min(devicePixelRatio || 1, 2);
  const size = () => { const { k, ox, oy } = fit(); return { k: k * sharp(), ox, oy }; };
  const alive = life(moving, size);
  const battles = () => MAPS.map(({ id, spot }) => ({ id, spot, won: progress.stars[id] > 0, open: isOpen(progress, id) }));
  function paint() {
    const now = JSON.stringify([innerWidth, innerHeight, sharp(), progress.stars, kingdom]);
    if (now === painted) return;
    painted = now;
    for (const c of [canvas, moving]) { c.width = Math.round(innerWidth * sharp()); c.height = Math.round(innerHeight * sharp()); }
    alive.set(battles(), paintLand(canvas, { ...size(), battles: battles() }));
  }
  // The land from before the last win heals before the eyes, then the next flag is planted.
  function heal() {
    const n = MAPS.findIndex((m) => m.id === fresh);
    const before = Object.assign(document.createElement('canvas'), { width: canvas.width, height: canvas.height });
    paintLand(before, { ...size(), battles: battles().map((b, i) => (i < n ? b : { ...b, won: i > n && b.won, open: i === n || (b.open && i !== n + 1) })) });
    alive.heal(before, n, () => { fresh = null; dropping = true; show(); dropping = false; sound('cleared'); if (!chosen) root.querySelector('.flag.next, .flag:last-of-type')?.focus(); });
  }

  function flags() {
    const { k, ox, oy } = fit();
    const after = MAPS[MAPS.findIndex((m) => m.id === fresh) + 1]; // its flag waits until the land has healed
    return MAPS.filter((m) => isOpen(progress, m.id) && !(fresh && m === after)).map((m) => {
      const { x, y } = spotAt(m.spot);
      const won = progress.stars[m.id] > 0;
      const node = el('button', { className: `flag${won ? '' : ' next'}${dropping && !won ? ' drops' : ''}${chosen === m.id ? ' chosen' : ''}${(x + ox) * k < 120 ? ' edge' : ''}`, ariaLabel: `Battle ${m.id}: ${m.name}, ${won ? `${starsWon(m.id)} stars` : 'not won yet'}`, onclick: () => choose(chosen === m.id ? null : m.id) },
        icon(won ? 38 : 56, 19, (g) => banner(g, won)), el('span', { className: 'title' }, el('b', { textContent: m.name }), won ? starRow(m.id, 11) : ''));
      node.dataset.map = m.id;
      Object.assign(node.style, { left: `${(((x + ox) * k) / innerWidth) * 100}%`, top: `${(((y + oy) * k) / innerHeight) * 100}%` });
      return node;
    });
  }

  function card(m) {
    const run = savedRun(m.id);
    const onLeft = spotAt(m.spot).x < LAND.w / 2;
    const trial = progress.stars[m.id] === 3;
    return el('section', { className: `panel ${onLeft ? 'right' : 'left'}`, ariaLabel: m.name },
      el('header', {}, m.name, el('button', { ariaLabel: 'Close', onclick: () => choose(null) }, signs('cross', 20))),
      starRow(m.id, 30),
      el('p', { textContent: NEXT[starsWon(m.id)] }),
      el('div', { className: 'cast' }, ...castOf(m.id).map((type) => { const c = icon(29, 10.4, (g) => head(g, type)); c.title = ENEMIES[type].name; c.role = 'img'; c.ariaLabel = ENEMIES[type].name; return c; })),
      ...(crowded() ? [el('button', { className: 'kit', ariaLabel: 'Choose spells, towers and wall units', onclick: () => { packing = true; show(); root.querySelector('.choices button').focus(); } }, el('span', { textContent: 'Spells, towers, walls' }), ...Object.values(progress.kit).flat().map((id) => nodePicture(NODES[id], 26)))] : []),
      el('div', { className: 'row' },
        ...(run ? [el('button', { className: 'primary', textContent: `Continue ${run.hard ? 'trial, ' : ''}wave ${run.wave}`, onclick: () => resume(m.id) })] : []),
        el('button', { className: run ? '' : 'primary', textContent: run ? 'New battle' : 'Fight', onclick: () => fight(m.id, { hard: false, run }) }),
        ...(trial ? [el('button', { className: 'trial', textContent: 'Hard trial', onclick: () => fight(m.id, { hard: true, run }) })] : [])));
  }

  // Nothing to choose while everything known fits in.
  const known = (part) => KIT[part].all.filter((id) => rankIn(progress, id));
  const crowded = () => Object.keys(KIT).some((part) => known(part).length > kitMax(progress, part));
  function kitPage() {
    const done = () => { packing = false; choose(chosen); };
    return el('section', { className: 'panel wide', ariaLabel: 'Choose spells, towers and wall units' },
      el('header', {}, 'Prepare for battle', el('button', { ariaLabel: 'Close', onclick: done }, signs('cross', 20))),
      ...Object.entries(KIT).filter(([part, { all }]) => all.length > kitMax(progress, part)).flatMap(([part, { name }]) => {
        const max = kitMax(progress, part);
        const along = progress.kit[part];
        return [el('h3', { ariaLive: 'polite' }, name, el('b', { textContent: `${along.length} of ${max}` })),
          el('div', { className: 'choices' }, ...known(part).map((id) => {
            const node = el('button', { ariaPressed: `${along.includes(id)}`, ariaDisabled: `${!along.includes(id) && along.length >= max}`, title: NODES[id].text?.() ?? nodeText(NODES[id]),
              onclick: () => { if (!pack(progress, id)) return; sound('build'); saveProgress(progress); const down = root.querySelector('.panel.wide').scrollTop; show(); root.querySelector('.panel.wide').scrollTop = down; root.querySelector(`[data-pack="${id}"]`).focus({ preventScroll: true }); } }, nodePicture(NODES[id], 40), NODES[id].name);
            node.dataset.pack = id;
            return node;
          }))];
      }),
      el('button', { className: 'primary', textContent: 'Done', onclick: done }));
  }

  function look(out) { // at the whole world, or back at this continent
    far = out;
    chosen = null;
    packing = false;
    show();
    root.querySelector(out ? '.continent' : '.world').focus();
  }

  function show() {
    if (!far) paint();
    const able = Object.keys(NODES).some((id) => canLearn(progress, id));
    root.replaceChildren(...(far ? world(sharp()) : [canvas, moving, ...flags(),
      el('button', { className: 'world', ariaLabel: 'The whole world', onclick: () => look(true) }, icon(34, 19, (g) => boat(g, 0, 9)), 'World')]),
      el('button', { className: 'leave', onclick: menu, ariaLabel: 'Menu' }, signs('menu', 24)),
      el('div', { className: 'plaque total', role: 'img', ariaLabel: `${earned(progress)} of ${MAPS.length * 4} stars, ${left(progress)} souls` }, signs('star', 26), total(), signs('soul', 26), `${left(progress)}`),
      el('button', { className: `upgrades${able ? ' primary waiting' : ''}`, onclick: () => choose('tree') }, signs('hammer', 34), 'Tech tree'),
      ...(chosen === 'tree' ? [tree.page] : chosen && packing ? [kitPage()] : chosen ? [card(MAPS.find((m) => m.id === chosen))] : []));
    if (chosen === 'tree') { alive.stop(); tree.show(); return; }
    if (far) { alive.stop(); clearTimeout(ahead); ahead = setTimeout(() => { if (far && !root.hidden) paint(); }, 400); return; } // the land is painted ahead of the first tap on it
    if (fresh) heal();
    alive.start();
  }
  function choose(what) {
    const before = chosen;
    chosen = what;
    show();
    (root.querySelector('.panel .primary, .tree nav [aria-pressed=true]') ?? root.querySelector(before === 'tree' ? '.upgrades' : `[data-map="${before}"]`))?.focus();
  }

  moving.addEventListener('click', () => { packing = false; if (chosen) choose(null); });
  addEventListener('keydown', (event) => { if (event.key === 'Escape' && !root.hidden && !root.inert && !(chosen === 'tree' && tree.fold())) (packing ? (packing = false, choose(chosen)) : chosen ? choose(null) : far ? look(false) : menu()); });
  let later;
  addEventListener('resize', () => { clearTimeout(later); later = setTimeout(() => { if (!root.hidden) show(); }, 150); });

  return {
    starRow,
    hint: (id) => NEXT[starsWon(id)],
    /** `what` is open from the start: the id of a map, 'tree', or 'world'. */
    open(what) {
      chosen = null;
      packing = false;
      root.hidden = false;
      if (what === 'world') { look(true); return; }
      far = false;
      show();
      if (what) { choose(what); return; }
      (root.querySelector('.flag.next') ?? [...root.querySelectorAll('.flag')].at(-1)).focus();
    },
    /** A battle waits to be continued. */
    waits: () => MAPS.some((m) => savedRun(m.id)),
    /** What `open` needs to come back to the same view. */
    view: () => (far ? 'world' : undefined),
    close() { root.hidden = true; alive.stop(); },
    /** After the kingdom changed its color. */
    repaint() { if (!root.hidden) show(); },
    /** The map `id` was won for the first time: its country heals when the land is next seen. */
    freed(id) { fresh = id; },
  };
}
