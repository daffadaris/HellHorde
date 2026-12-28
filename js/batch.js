// Draws a crowd in one go. Every picture put on a canvas costs a phone the same, however small it is, and a late wave puts
// more than a thousand on it each frame. This stands in for the canvas while the field is drawn: it collects the pictures
// in their order, has WebGL draw them all at once and puts the result on the canvas. What it can't collect (paths, text)
// it passes on, after drawing what came before it, so the order always holds.

const PAGE = 2048; // side of a texture that holds the pictures; every phone with WebGL 2 can take it
const PAGES = 4;
const EACH = 16; // numbers per picture: corner, both sides, place on the page, color, page, whether it only adds light

const VERTEX = `#version 300 es
layout(location = 0) in vec4 at; layout(location = 1) in vec4 side; layout(location = 2) in vec4 from; layout(location = 3) in vec4 look;
uniform vec2 size;
out vec2 uv; flat out vec4 kind; flat out float alpha;
void main() {
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vec2 p = (at.xy + at.zw * q.x + side.xy * q.y) / size;
  uv = from.xy + from.zw * q;
  kind = look; alpha = side.z;
  gl_Position = vec4(p.x * 2. - 1., 1. - p.y * 2., 0., 1.);
}`;
const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D pages[${PAGES}];
in vec2 uv; flat in vec4 kind; flat in float alpha;
out vec4 color;
void main() {
  int page = int(kind.w);
  vec4 c = ${Array.from({ length: PAGES }, (_, i) => (i < PAGES - 1 ? `page == ${i} ? texture(pages[${i}], uv) : ` : `texture(pages[${i}], uv)`)).join('')};
  color = vec4(c.rgb * kind.rgb, c.a) * abs(alpha);
  if (alpha < 0.) color.a = 0.;
}`;

/** Finds room for pictures on pages of `side` by `side`: rows as high as the first one in them. */
export function shelves(side, pages) {
  const rows = [];
  const used = Array(pages).fill(0);
  return (w, h) => {
    let row = null;
    for (const r of rows) if (r.h >= h && r.h <= h * 1.3 && side - r.x >= w && (!row || r.h < row.h)) row = r;
    if (!row) {
      const page = used.findIndex((y) => side - y >= h);
      if (page < 0 || w > side) return null;
      rows.push(row = { page, x: 0, y: used[page], h });
      used[page] += h;
    }
    row.x += w;
    return { page: row.page, x: row.x - w, y: row.y };
  };
}

/** What stands in for `paper`, a 2D canvas context, between `begin` and `end`. `begin` returns false where WebGL is missing or lost. */
export function batch(paper) {
  const sheet = document.createElement('canvas');
  const spare = document.createElement('canvas');
  const gl = sheet.getContext('webgl2', { antialias: false, depth: false, failIfMajorPerformanceCaveat: true });
  let ready = false;
  let [n, data] = [0, new Float32Array(EACH * 1024)];
  let [room, textures, places, white, program] = [];
  const colors = new Map();
  const me = { globalAlpha: 1, globalCompositeOperation: 'source-over', fillStyle: '#000' };
  let [a, b, c, d, e, f] = [1, 0, 0, 1, 0, 0];
  let clipped = false; // what is cut off can't be collected
  const kept = [];

  function forget() { // the pictures are painted anew
    for (const t of textures ?? []) gl.deleteTexture(t);
    [room, textures, places, white] = [shelves(PAGE, PAGES), [], new Map(), null];
  }
  function setUp() {
    program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    gl.uniform1iv(gl.getUniformLocation(program, 'pages'), Array.from({ length: PAGES }, (_, i) => i));
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    for (let i = 0; i < 4; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, EACH * 4, i * 16);
      gl.vertexAttribDivisor(i, 1);
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    textures = null;
    forget();
    ready = true;
  }

  // Where a part of a picture lies on the pages; put there when first seen. Null when they are full.
  function placeOf(img, sx, sy, sw, sh) {
    let parts = places.get(img);
    if (!parts) places.set(img, parts = new Map());
    const key = (sy * 8192 + sx) * 8192 + sh;
    let at = parts.get(key);
    if (at !== undefined) return at;
    at = room(sw + 2, sh + 2);
    parts.set(key, at);
    if (!at) return null;
    let source = img;
    if (sw !== img.width || sh !== img.height) {
      Object.assign(spare, { width: sw, height: sh });
      spare.getContext('2d').drawImage(img, -sx, -sy);
      source = spare;
    }
    gl.activeTexture(gl.TEXTURE0 + at.page);
    if (!textures[at.page]) {
      gl.bindTexture(gl.TEXTURE_2D, textures[at.page] = gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, PAGE, PAGE, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
    }
    gl.texSubImage2D(gl.TEXTURE_2D, 0, at.x + 1, at.y + 1, gl.RGBA, gl.UNSIGNED_BYTE, source);
    Object.assign(at, { u: (at.x + 1) / PAGE, v: (at.y + 1) / PAGE, w: sw / PAGE, h: sh / PAGE });
    return at;
  }
  function collect(at, x, y, w, h, red, green, blue, alpha) {
    if ((n + 1) * EACH > data.length) { const more = new Float32Array(data.length * 2); more.set(data); data = more; }
    let i = n++ * EACH;
    data[i++] = a * x + c * y + e; data[i++] = b * x + d * y + f;
    data[i++] = a * w; data[i++] = b * w; data[i++] = c * h; data[i++] = d * h;
    data[i++] = me.globalCompositeOperation === 'lighter' ? -alpha : alpha; i++;
    data[i++] = at.u; data[i++] = at.v; data[i++] = at.w; data[i++] = at.h;
    data[i++] = red; data[i++] = green; data[i++] = blue; data[i++] = at.page;
  }
  function flush() {
    if (!n) return;
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, n * EACH), gl.STREAM_DRAW);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    n = 0;
    paper.save();
    paper.setTransform(1, 0, 0, 1, 0, 0);
    Object.assign(paper, { globalAlpha: 1, globalCompositeOperation: 'source-over' });
    paper.drawImage(sheet, 0, 0);
    paper.restore();
  }
  function pass(name, args) {
    flush();
    paper.setTransform(a, b, c, d, e, f);
    Object.assign(paper, me);
    return paper[name](...args);
  }
  const plain = () => !clipped && (me.globalCompositeOperation === 'source-over' || me.globalCompositeOperation === 'lighter');

  const stand = {
    drawImage(img, ...args) {
      const [sx, sy, sw, sh, x, y, w, h] = args.length === 8 ? args : [0, 0, img.width, img.height, args[0], args[1], args[2] ?? img.width, args[3] ?? img.height];
      const at = plain() && img instanceof HTMLCanvasElement ? placeOf(img, sx, sy, sw, sh) : null;
      if (at) collect(at, x, y, w, h, 1, 1, 1, me.globalAlpha); else pass('drawImage', [img, ...args]);
    },
    fillRect(x, y, w, h) {
      let color = colors.get(me.fillStyle);
      if (color === undefined && typeof me.fillStyle === 'string') { // the canvas knows how to read any color
        paper.fillStyle = me.fillStyle;
        const text = paper.fillStyle;
        color = text[0] === '#' ? [1, 3, 5].map((i) => parseInt(text.slice(i, i + 2), 16) / 255).concat(1) : text.match(/[\d.]+/g).map((v, i) => (i < 3 ? v / 255 : Number(v)));
        colors.set(me.fillStyle, color);
      }
      if (!white) {
        Object.assign(spare, { width: 8, height: 8 });
        const g = spare.getContext('2d');
        g.fillStyle = '#fff';
        g.fillRect(0, 0, 8, 8);
        const at = placeOf(spare, 0, 0, 8, 8);
        places.delete(spare); // it is used for other pictures
        white = at && { page: at.page, u: at.u + at.w / 2, v: at.v + at.h / 2, w: 0, h: 0 };
      }
      if (color && white && plain()) collect(white, x, y, w, h, ...color.slice(0, 3), color[3] * me.globalAlpha); else pass('fillRect', [x, y, w, h]);
    },
    save() { kept.push([a, b, c, d, e, f, clipped, me.globalAlpha, me.globalCompositeOperation, me.fillStyle]); paper.save(); },
    restore() {
      if (!kept.length) return;
      [a, b, c, d, e, f, clipped, me.globalAlpha, me.globalCompositeOperation, me.fillStyle] = kept.pop();
      paper.restore();
    },
    translate(x, y) { e += a * x + c * y; f += b * x + d * y; },
    scale(x, y) { a *= x; b *= x; c *= y; d *= y; },
    rotate(angle) { const [cos, sin] = [Math.cos(angle), Math.sin(angle)]; [a, b, c, d] = [a * cos + c * sin, b * cos + d * sin, c * cos - a * sin, d * cos - b * sin]; },
    setTransform(...m) { [a, b, c, d, e, f] = m; },
    clip(...args) { pass('clip', args); clipped = true; },
    forget() { if (ready) forget(); },
    begin() {
      if (!ready || gl.isContextLost()) return false;
      const { canvas } = paper;
      if (sheet.width !== canvas.width || sheet.height !== canvas.height) {
        Object.assign(sheet, { width: canvas.width, height: canvas.height });
        gl.viewport(0, 0, sheet.width, sheet.height);
        gl.uniform2f(gl.getUniformLocation(program, 'size'), sheet.width, sheet.height);
      }
      ({ a, b, c, d, e, f } = paper.getTransform());
      Object.assign(me, { globalAlpha: 1, globalCompositeOperation: 'source-over', fillStyle: '#000' });
      paper.save();
      return true;
    },
    end() { flush(); paper.restore(); },
  };
  for (const key of Object.keys(me)) Object.defineProperty(stand, key, { get: () => me[key], set(value) { me[key] = value; } });
  for (const [key, { value }] of Object.entries(Object.getOwnPropertyDescriptors(Object.getPrototypeOf(paper)))) { // everything else a canvas can do
    if (key in stand) continue;
    if (typeof value === 'function') stand[key] = (...args) => pass(key, args);
    else Object.defineProperty(stand, key, { get: () => paper[key], set(v) { paper[key] = v; } });
  }

  if (gl) {
    setUp();
    sheet.addEventListener('webglcontextlost', (event) => { event.preventDefault(); ready = false; }); // phones take it away from a page in the background
    sheet.addEventListener('webglcontextrestored', () => { sheet.width = 0; setUp(); });
  }
  return stand;
}
