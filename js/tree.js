// The page of the tech tree: a tab per area, and in it a tree that grows out of one root in the middle.
// Big square nodes open something new, small square ones another form of it, round ones improve it in ranks.
import { ink, shape } from './paint.js';
import { MAPS } from './maps.js';
import { canLearn, forget, isReady, learn, left, missing, nextCost, rankIn, saveProgress } from './progress.js';
import { BOARDS, NODES, SCREEN, TABS, kitPart } from './tech.js';
import { sound } from './sound.js';

const TAB_SIGNS = { powers: 'magic', towers: 'tower', soldiers: 'drill', town: 'coin', walls: 'wall', base: 'flag' };
const ALL = Object.values(NODES);
const isRound = (n) => n.costs.length > 1;

/** `signs`, `nodePicture` and `nodeText` draw and describe, `close` leaves the page. */
export function techTree({ el, signs, progress, nodePicture, nodeText, close }) {
  const page = el('section', { className: 'tree', ariaLabel: 'Tech tree' });
  let tab = 'powers';
  let picked = null; // the node that is explained
  let seen = null; // how far the board is dragged; null for its middle

  const inTab = () => ALL.filter((n) => n.tab === tab);
  const has = (n) => rankIn(progress, n.id) > 0;
  const souls = (cost, size) => [signs('soul', size), `${cost}`];
  const pick = (id) => { picked = id; show(); };
  const battle = (id) => MAPS.find((m) => m.id === id).name;
  const lacks = (n) => { // "win The Ring of Fire and research Soul beam first"
    const all = missing(progress, n.id);
    const [won, known] = [all.filter((o) => typeof o === 'number'), all.filter((o) => typeof o === 'string')];
    return `${[...won.map((o) => `win ${battle(o)}`), ...(known.length ? [`research ${known.map((o) => NODES[o].name).join(' and ')}`] : [])].join(' and ')} first`;
  };
  const given = (n) => (n.gift && has(n) ? `won in ${battle(n.gift)}` : n.open ? 'known from the start' : '');
  const upper = (text) => text && text[0].toUpperCase() + text.slice(1);

  function button(n) {
    const have = progress.tech[n.id] ?? 0;
    const cost = nextCost(progress, n.id);
    const locked = !isReady(progress, n.id);
    const about = given(n) || (locked ? lacks(n) : cost === null ? 'complete' : `${isRound(n) ? `rank ${have} of ${n.costs.length}, ` : ''}${cost} souls`);
    const price = locked || cost === null ? [] : [el('i', {}, ...souls(cost, 12))];
    const node = el('button', { className: ['node', n.at ? 'big' : 'small', locked ? 'locked' : canLearn(progress, n.id) ? 'able' : '', has(n) ? 'has' : '', isRound(n) ? 'round' : ''].join(' '),
      ariaPressed: `${picked === n.id}`, ariaLabel: `${n.name}, ${about}`, onclick: () => pick(picked === n.id ? null : n.id) },
    locked && !n.at ? signs('lock', 40) : nodePicture(n, n.at ? 100 : 66),
    ...(n.at ? [el('span', { className: n.at[2] < 0 ? 'under' : 'over' }, n.name, ...price)] : price),
    ...(locked && n.at ? [signs('lock', 16)] : []));
    node.dataset.node = n.id;
    return node;
  }

  function card(n) {
    const have = progress.tech[n.id] ?? 0;
    const cost = nextCost(progress, n.id);
    const text = n.text ?? (() => nodeText(n));
    const short = (cost ?? 0) - left(progress);
    const home = has(n) && kitPart(n.id) && !progress.kit[kitPart(n.id)].includes(n.id);
    const state = home ? 'Stays at home. Choose it on the card of a battle' : given(n) ? upper(given(n)) : !isReady(progress, n.id) ? upper(lacks(n)) : cost === null ? 'Complete' : short > 0 ? `${short} more souls needed` : '';
    const buy = () => {
      if (!learn(progress, n.id)) return;
      sound('build');
      saveProgress(progress);
      show();
      page.querySelector(`[data-node="${n.id}"]`).classList.add('new');
    };
    return el('aside', { className: 'plaque', ariaLive: 'polite' },
      el('h2', { textContent: n.name }),
      ...(isRound(n) ? [el('div', { className: 'ranks', role: 'img', ariaLabel: `Rank ${have} of ${n.costs.length}` }, ...n.costs.map((_, i) => el('i', { className: i < have ? 'on' : '' })))] : []),
      ...(have && cost !== null ? [el('small', { textContent: `Now: ${text(have)}` })] : []),
      el('p', { textContent: `${have && cost !== null ? 'Next: ' : ''}${text(cost === null ? have : have + 1)}` }),
      ...(state ? [el('small', { className: 'state', textContent: state })] : []),
      ...(cost === null || !isReady(progress, n.id) ? [] : [el('button', { className: 'learn primary', disabled: !canLearn(progress, n.id), ariaLabel: `${have ? 'Improve' : 'Research'} ${n.name} for ${cost} souls`, onclick: buy }, isRound(n) ? 'Improve' : 'Research', ...souls(cost, 20))]));
  }

  // A small tree is stretched to the pane, its nodes grow with the smaller side of it. A large one is dragged through it.
  function arrange() {
    const [pane, board] = [page.querySelector('.pane'), page.querySelector('.board')];
    const [seenW, seenH] = [pane.clientWidth, pane.clientHeight];
    const [W, H] = BOARDS[tab] ?? SCREEN;
    const fits = Math.min(seenW / W, seenH / H); // on a large screen all of it shows
    const u = Math.min(1.9, seenW / SCREEN[0], seenH / SCREEN[1], Math.max(1, fits));
    const [w, h] = [Math.max(seenW, W * u), Math.max(seenH, H * u)];
    Object.assign(board.style, { width: `${w}px`, height: `${h}px` });
    seen ??= [(w - seenW) / 2, (h - seenH) / 2];
    [pane.scrollLeft, pane.scrollTop] = seen;
    const spots = {};
    const set = (n, x, y, size) => {
      spots[n.id] = [x, y];
      Object.assign(page.querySelector(`[data-node="${n.id}"]`).style, { left: `${x}px`, top: `${y}px`, width: `${size * u}px`, height: `${size * u}px`, fontSize: `${Math.max(12, 12.5 * u)}px` });
    };
    for (const n of inTab().filter((o) => o.at)) {
      const [x, y] = [(n.at[0] / W) * w, (n.at[1] / H) * h];
      set(n, x, y, 48);
      const kids = inTab().filter((o) => o.of === n.id && !o.at);
      kids.forEach((o, i) => { // a fan, away from the root
        const turn = (i - (kids.length - 1) / 2) * 0.95;
        set(o, x + Math.sin(turn) * 64 * u, y + Math.cos(turn) * 64 * u * n.at[2], isReady(progress, o.id) ? 34 : 24);
      });
    }
    const root = [w / 2, h / 2];
    Object.assign(page.querySelector('.root').style, { left: `${root[0]}px`, top: `${root[1]}px`, width: `${46 * u}px`, height: `${46 * u}px` });

    const canvas = pane.querySelector('canvas');
    const sharp = Math.min(devicePixelRatio || 1, 2);
    Object.assign(canvas, { width: w * sharp, height: h * sharp });
    const g = canvas.getContext('2d');
    g.scale(sharp, sharp);
    for (const [size, color] of [[1, '#1d1614'], [0.72, '#241b18'], [0.42, '#2d221d']]) { // light around the root, in flat steps
      const at = (i) => { const a = (i / 14) * Math.PI * 2; const r = size * (0.52 + 0.05 * Math.sin(i * 2.4 + size * 9)); return [root[0] + Math.cos(a) * r * w, root[1] + Math.sin(a) * r * h * 1.1]; };
      ink(g, shape(...Array.from({ length: 14 }, (_, i) => at(i))), color, 0, color);
    }
    g.lineCap = 'round';
    const lit = (n) => (has(n) ? 2 : isReady(progress, n.id) ? 1 : 0);
    for (const n of inTab().sort((a, b) => lit(a) - lit(b))) { // the lit ones on top
      const [x1, y1] = spots[n.id];
      const path = new Path2D();
      for (const [x0, y0] of [spots[n.needs] ?? root, ...(n.also ? [spots[n.also]] : [])]) { // from both parents, if it has two
        path.moveTo(x0, y0);
        if (n.at) path.bezierCurveTo(x0 + (x1 - x0) * 0.55, y0 + (y1 - y0) * 0.1, x0 + (x1 - x0) * 0.6, y0 + (y1 - y0) * 0.95, x1, y1); // a bough
        else path.lineTo(x1, y1);
      }
      const thick = n.at ? 1 : 0.6;
      for (const [width, color] of [[[7, '#0f0b0b'], [3, '#463c3a']], [[9, '#0f0b0b'], [5, '#9a8874']], [[15, '#4fe0b826'], [10.5, '#0f0b0b'], [6.5, '#23a589'], [2.6, '#c4ffec']]][lit(n)]) { g.lineWidth = width * u * thick; g.strokeStyle = color; g.stroke(path); }
    }
    for (const n of inTab().filter((o) => isRound(o) && isReady(progress, o.id))) { // a ring with a piece for every rank
      const [[x, y], step] = [spots[n.id], (Math.PI * 2) / n.costs.length];
      const arc = (from, to, width, color) => { g.beginPath(); g.arc(x, y, ((n.at ? 24 : 17) + 2) * u, from, to); g.lineWidth = width * u; g.strokeStyle = color; g.stroke(); };
      g.lineCap = 'butt';
      arc(0, 7, 6.6, '#0f0b0b');
      n.costs.forEach((_, i) => arc(i * step - Math.PI / 2 + 0.1, (i + 1) * step - Math.PI / 2 - 0.1, 3.4, i < (progress.tech[n.id] ?? 0) ? '#4fe0b8' : '#6a5d5a'));
    }

    if (!picked) return;
    const about = page.querySelector('aside'); // beside its node, on the side with more room
    const [x, y] = spots[picked];
    const gap = (NODES[picked].at ? 24 : 17) * u + 12;
    Object.assign(about.style, { width: `${Math.max(186, Math.min(290, seenW * 0.26))}px`, maxHeight: `${seenH - 8}px` });
    const [left, top] = [pane.scrollLeft, pane.scrollTop];
    const within = (at, from, room) => Math.max(from + 4, Math.min(from + room - 4, at));
    about.style.left = `${within(x < left + seenW / 2 ? x + gap : x - gap - about.offsetWidth, left, seenW - about.offsetWidth)}px`;
    about.style.top = `${within(y - about.offsetHeight / 2, top, seenH - about.offsetHeight)}px`;
  }

  // Fingers and wheels scroll by themselves, a mouse has to drag.
  function drag(event) {
    if (event.pointerType !== 'mouse' || event.button) return;
    const pane = event.currentTarget;
    const from = [event.clientX + pane.scrollLeft, event.clientY + pane.scrollTop];
    let moved = false;
    const move = (e) => {
      moved ||= Math.hypot(e.clientX - event.clientX, e.clientY - event.clientY) > 6;
      if (moved) [pane.scrollLeft, pane.scrollTop] = [from[0] - e.clientX, from[1] - e.clientY];
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', () => {
      removeEventListener('pointermove', move);
      if (!moved) return;
      const still = (e) => e.stopPropagation(); // letting go is not a click
      addEventListener('click', still, { capture: true });
      setTimeout(() => removeEventListener('click', still, { capture: true }));
    }, { once: true });
  }

  function show() {
    const held = document.activeElement?.closest?.('.tree button');
    const again = held && (held.dataset.node ? `[data-node="${held.dataset.node}"]` : held.dataset.tab ? `[data-tab="${held.dataset.tab}"]` : held.classList.contains('learn') ? '.learn:not(:disabled), .node[aria-pressed=true]' : '');
    page.replaceChildren(
      el('header', {}, el('b', { textContent: 'Tech tree' }), el('span', { className: 'purse', role: 'img', ariaLabel: `${left(progress)} souls to spend` }, ...souls(left(progress), 26)),
        el('button', { textContent: 'Take all back', disabled: !Object.keys(progress.tech).length, onclick: () => { forget(progress); saveProgress(progress); pick(null); } }),
        el('button', { ariaLabel: 'Close', onclick: close }, signs('cross', 20))),
      el('nav', {}, ...Object.entries(TABS).map(([id, name]) => {
        const node = el('button', { ariaPressed: `${tab === id}`, className: ALL.some((n) => n.tab === id && canLearn(progress, n.id)) ? 'waiting' : '', onclick: () => { tab = id; seen = null; pick(null); } }, signs(TAB_SIGNS[id], 24), name);
        node.dataset.tab = id;
        return node;
      })),
      el('div', { className: 'pane', onpointerdown: drag, onscroll: (e) => { seen = [e.target.scrollLeft, e.target.scrollTop]; } }, el('div', { className: 'board' }, el('canvas', { ariaHidden: 'true', onclick: () => pick(null) }), el('div', { className: 'root', ariaHidden: 'true' }, signs(TAB_SIGNS[tab], 90)),
        ...inTab().flatMap((n) => (n.id === picked ? [button(n), card(n)] : [button(n)])))));
    arrange();
    if (again) page.querySelector(again)?.focus({ preventScroll: true });
  }

  return { page, show, /** Closes the card of a node, if one is open. */ fold: () => Boolean(picked) && (pick(null), true) };
}
