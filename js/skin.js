// Frames of gray stone for the panels and buttons, painted once at the start and used by the page as border images.
import { rect, shape, ink, line } from './paint.js';

const SHARP = 3; // canvas pixels per CSS pixel
const BLACK = '#0f0b0b';

function frame(name, size, paint) {
  const c = Object.assign(document.createElement('canvas'), { width: size * SHARP, height: size * SHARP });
  const g = c.getContext('2d');
  g.scale(SHARP, SHARP);
  paint(g, size);
  document.documentElement.style.setProperty(`--${name}`, `url(${c.toDataURL()})`);
}

// A stone rim with light on its upper edge and a dark face inside it, `at` from the border.
function slab(g, n, at, r, rim, face) {
  const box = (d, radius) => rect(at + d, at + d, n - (at + d) * 2, n - (at + d) * 2, radius);
  ink(g, box(1, r), rim[1], 1, BLACK);
  g.save();
  g.clip(box(1, r));
  g.translate(-0.8, -1);
  g.fillStyle = rim[0];
  g.fill(new Path2D(`M0 0H${n}V${at + 3.2}H${at + 3.2}V${n}H0Z`));
  g.restore();
  g.fillStyle = BLACK;
  g.fill(box(4, r - 2.4));
  g.fillStyle = face[1];
  g.fill(box(5, r - 3));
  if (face[0] === face[1]) return;
  g.save(); // two flat tones, the lighter one above
  g.clip(box(5, r - 3));
  g.fillStyle = face[0];
  g.fillRect(0, 0, n, n * 0.52);
  g.restore();
}

function panel(g, n) {
  slab(g, n, 5, 7, ['#a5a5aa', '#66666c'], ['#1f1613', '#1f1613']);
  for (let q = 0; q < 4; q++) { // a square hook of stone around every corner
    g.save();
    g.translate(n / 2, n / 2);
    g.rotate((q * Math.PI) / 2);
    g.translate(-n / 2, -n / 2);
    ink(g, shape([1.4, 1.4], [23, 1.4], [23, 13], [13, 13], [13, 23], [1.4, 23]), ['#b9b9be', '#8f8f95', '#707077', '#8f8f95'][q], 1.2, BLACK);
    line(g, [[19.4, 9.6], [19.4, 5], [5, 5], [5, 19.4], [9.6, 19.4]], 1.8, '#3d3d43');
    g.restore();
  }
}

const plate = (rim, face) => (g, n) => slab(g, n, 0.4, 8, rim, face);
const STONE = ['#b4b4b9', '#6c6c73'];

frame('panel', 90, panel);
frame('iron', 60, plate(STONE, ['#3a2c26', '#271c18']));
frame('hot', 60, plate(['#ffe48a', '#c98a24'], ['#ee4a2c', '#c42f1c']));
frame('lit', 60, plate(['#fff0a8', '#e0a42e'], ['#7a5626', '#5e3f1a']));
frame('off', 60, plate(['#77777c', '#4c4c52'], ['#2b221f', '#211917']));
frame('tile-gold', 60, plate(STONE, ['#f2a92a', '#d07f1a']));
frame('tile-fire', 60, plate(STONE, ['#d8401e', '#a92412']));
frame('tile-ice', 60, plate(STONE, ['#48b9e0', '#2b8dbd']));
frame('tile-leaf', 60, plate(STONE, ['#3f9a58', '#2b7543']));
frame('tile-dusk', 60, plate(STONE, ['#7d46c0', '#5a2c94']));
