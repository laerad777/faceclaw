// A small deterministic SVG rasterizer for scripts/render-fork-preview.cjs: the
// host-side stand-in for the native icon renderer (Android IconRenderer, iOS
// SVGKit) behind app/native/svg-rasterizer.ts. It covers what app/graphics/icons.ts
// uses: path (M L H V C S Q T A Z, absolute and relative), circle, ellipse,
// rect (with rx), line; stroked white with round caps and joins when the
// root says fill="none", otherwise filled (nonzero). Output is size x size
// 8-bit coverage, like IconRenderer.renderSvgGray.

const SUPERSAMPLE = 4;
const CURVE_STEPS = 16;

function attributes(text) {
  const out = {};
  for (const match of text.matchAll(/([a-zA-Z][a-zA-Z0-9:-]*)="([^"]*)"/g)) out[match[1]] = match[2];
  return out;
}

function tokenize(d) {
  const tokens = [];
  let i = 0;
  while (i < d.length) {
    const ch = d[i];
    if (/[a-zA-Z]/.test(ch)) { tokens.push(ch); i++; continue; }
    if (/[\s,]/.test(ch)) { i++; continue; }
    const match = /^[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/.exec(d.slice(i));
    if (!match) throw new Error(`bad path data near ${d.slice(i, i + 10)}`);
    tokens.push(match[0]);
    i += match[0].length;
  }
  return tokens;
}

/** Split an arc flag pair that SVG lets run together ("01" or "011.5"). */
function takeFlag(tokens, index) {
  const token = tokens[index];
  if (token.length > 1 && (token[0] === '0' || token[0] === '1') && token[1] !== '.') {
    tokens.splice(index, 1, token[0], token.slice(1));
  }
  return Number(tokens[index]);
}

function arcPoints(x1, y1, rx, ry, phiDeg, largeArc, sweep, x2, y2) {
  if (rx === 0 || ry === 0) return [[x2, y2]];
  const phi = (phiDeg * Math.PI) / 180;
  const cos = Math.cos(phi), sin = Math.sin(phi);
  const dx = (x1 - x2) / 2, dy = (y1 - y2) / 2;
  const xp = cos * dx + sin * dy, yp = -sin * dx + cos * dy;
  rx = Math.abs(rx); ry = Math.abs(ry);
  const lambda = (xp * xp) / (rx * rx) + (yp * yp) / (ry * ry);
  if (lambda > 1) { rx *= Math.sqrt(lambda); ry *= Math.sqrt(lambda); }
  const num = rx * rx * ry * ry - rx * rx * yp * yp - ry * ry * xp * xp;
  const den = rx * rx * yp * yp + ry * ry * xp * xp;
  let coef = Math.sqrt(Math.max(0, num / den));
  if (largeArc === sweep) coef = -coef;
  const cxp = (coef * rx * yp) / ry, cyp = (-coef * ry * xp) / rx;
  const cx = cos * cxp - sin * cyp + (x1 + x2) / 2;
  const cy = sin * cxp + cos * cyp + (y1 + y2) / 2;
  const angle = (ux, uy, vx, vy) => Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
  const theta = angle(1, 0, (xp - cxp) / rx, (yp - cyp) / ry);
  let delta = angle((xp - cxp) / rx, (yp - cyp) / ry, (-xp - cxp) / rx, (-yp - cyp) / ry);
  if (!sweep && delta > 0) delta -= 2 * Math.PI;
  if (sweep && delta < 0) delta += 2 * Math.PI;
  const steps = Math.max(4, Math.ceil((Math.abs(delta) / (Math.PI / 2)) * CURVE_STEPS / 2));
  const points = [];
  for (let s = 1; s <= steps; s++) {
    const t = theta + (delta * s) / steps;
    const ex = rx * Math.cos(t), ey = ry * Math.sin(t);
    points.push([cos * ex - sin * ey + cx, sin * ex + cos * ey + cy]);
  }
  return points;
}

/** Path data to subpaths of points, each { points, closed }. */
function flattenPath(d) {
  const tokens = tokenize(d);
  const subpaths = [];
  let current = null;
  let x = 0, y = 0, startX = 0, startY = 0;
  let lastControl = null, lastCommand = '';
  let i = 0, command = '';
  const num = () => Number(tokens[i++]);
  const moveTo = (nx, ny) => {
    current = { points: [[nx, ny]], closed: false };
    subpaths.push(current);
    x = startX = nx; y = startY = ny;
  };
  const lineTo = (nx, ny) => { current.points.push([nx, ny]); x = nx; y = ny; };
  const cubic = (c1x, c1y, c2x, c2y, ex, ey) => {
    for (let s = 1; s <= CURVE_STEPS; s++) {
      const t = s / CURVE_STEPS, u = 1 - t;
      current.points.push([
        u * u * u * x + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * ex,
        u * u * u * y + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * ey,
      ]);
    }
    lastControl = [c2x, c2y]; x = ex; y = ey;
  };
  const quad = (cx, cy, ex, ey) => {
    for (let s = 1; s <= CURVE_STEPS; s++) {
      const t = s / CURVE_STEPS, u = 1 - t;
      current.points.push([u * u * x + 2 * u * t * cx + t * t * ex, u * u * y + 2 * u * t * cy + t * t * ey]);
    }
    lastControl = [cx, cy]; x = ex; y = ey;
  };
  while (i < tokens.length) {
    if (/[a-zA-Z]/.test(tokens[i])) command = tokens[i++];
    const rel = command === command.toLowerCase();
    const ox = rel ? x : 0, oy = rel ? y : 0;
    switch (command.toUpperCase()) {
      case 'M': moveTo(ox + num(), oy + num()); command = rel ? 'l' : 'L'; lastControl = null; break;
      case 'L': lineTo(ox + num(), oy + num()); lastControl = null; break;
      case 'H': lineTo(ox + num(), y); lastControl = null; break;
      case 'V': lineTo(x, oy + num()); lastControl = null; break;
      case 'C': cubic(ox + num(), oy + num(), ox + num(), oy + num(), ox + num(), oy + num()); break;
      case 'S': {
        const reflect = lastControl && /[CS]/i.test(lastCommand) ? [2 * x - lastControl[0], 2 * y - lastControl[1]] : [x, y];
        cubic(reflect[0], reflect[1], ox + num(), oy + num(), ox + num(), oy + num());
        break;
      }
      case 'Q': quad(ox + num(), oy + num(), ox + num(), oy + num()); break;
      case 'T': {
        const reflect = lastControl && /[QT]/i.test(lastCommand) ? [2 * x - lastControl[0], 2 * y - lastControl[1]] : [x, y];
        quad(reflect[0], reflect[1], ox + num(), oy + num());
        break;
      }
      case 'A': {
        const rx = num(), ry = num(), phi = num();
        const large = takeFlag(tokens, i); i++;
        const sweep = takeFlag(tokens, i); i++;
        const ex = ox + num(), ey = oy + num();
        for (const point of arcPoints(x, y, rx, ry, phi, large, sweep, ex, ey)) current.points.push(point);
        x = ex; y = ey; lastControl = null;
        break;
      }
      case 'Z':
        current.closed = true; x = startX; y = startY; lastControl = null;
        // A drawing command after Z without M starts at the subpath's start.
        current = { points: [[x, y]], closed: false }; subpaths.push(current);
        break;
      default: throw new Error(`unsupported path command ${command}`);
    }
    lastCommand = command;
  }
  return subpaths.filter((sub) => sub.points.length > 1);
}

function ellipse(cx, cy, rx, ry) {
  const points = [];
  const steps = 48;
  for (let s = 0; s < steps; s++) {
    const t = (2 * Math.PI * s) / steps;
    points.push([cx + rx * Math.cos(t), cy + ry * Math.sin(t)]);
  }
  return { points, closed: true };
}

function roundedRect(x, y, w, h, rx, ry) {
  rx = Math.min(rx, w / 2); ry = Math.min(ry || rx, h / 2);
  if (!rx) return { points: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], closed: true };
  const points = [];
  const corner = (cx, cy, from) => {
    for (let s = 0; s <= 8; s++) {
      const t = from + (Math.PI / 2) * (s / 8);
      points.push([cx + rx * Math.cos(t), cy + ry * Math.sin(t)]);
    }
  };
  corner(x + w - rx, y + ry, -Math.PI / 2);
  corner(x + w - rx, y + h - ry, 0);
  corner(x + rx, y + h - ry, Math.PI / 2);
  corner(x + rx, y + ry, Math.PI);
  return { points, closed: true };
}

function shapes(svg) {
  const out = [];
  for (const match of svg.matchAll(/<(path|circle|ellipse|rect|line)\b([^>]*?)\/?>/g)) {
    const a = attributes(match[2]);
    const n = (key, fallback = 0) => (a[key] === undefined ? fallback : Number(a[key]));
    let subs;
    switch (match[1]) {
      case 'path': subs = flattenPath(a.d); break;
      case 'circle': subs = [ellipse(n('cx'), n('cy'), n('r'), n('r'))]; break;
      case 'ellipse': subs = [ellipse(n('cx'), n('cy'), n('rx'), n('ry'))]; break;
      case 'rect': subs = [roundedRect(n('x'), n('y'), n('width'), n('height'), n('rx'), n('ry', n('rx')))]; break;
      case 'line': subs = [{ points: [[n('x1'), n('y1')], [n('x2'), n('y2')]], closed: false }]; break;
    }
    out.push({ subs, fill: a.fill });
  }
  return out;
}

/** size x size coverage (0..255) of `svg`, stroked at strokeWidth viewBox units or filled. */
function rasterizeSvgCoverage(svg, size, strokeWidth) {
  const root = attributes(/<svg\b([^>]*)>/.exec(svg)[1]);
  const group = /<g\b([^>]*)>/.exec(svg);
  const groupFill = group ? attributes(group[1]).fill : undefined;
  const [vx, vy, vw, vh] = (root.viewBox ?? '0 0 24 24').split(/[\s,]+/).map(Number);
  const scale = size / Math.max(vw, vh);
  const offsetX = (size - vw * scale) / 2, offsetY = (size - vh * scale) / 2;
  const n = size * SUPERSAMPLE;
  const hits = new Uint8Array(n * n);
  const toSample = ([px, py]) => [((px - vx) * scale + offsetX) * SUPERSAMPLE, ((py - vy) * scale + offsetY) * SUPERSAMPLE];
  const rootStrokes = root.fill === 'none';
  const halfWidth = (strokeWidth * scale * SUPERSAMPLE) / 2;
  for (const shape of shapes(svg)) {
    const fill = shape.fill ?? groupFill ?? (rootStrokes ? 'none' : '#fff');
    const subs = shape.subs.map((sub) => ({ closed: sub.closed, points: sub.points.map(toSample) }));
    if (fill === 'none') {
      for (const sub of subs) {
        const pts = sub.closed ? [...sub.points, sub.points[0]] : sub.points.length === 1 ? [sub.points[0], sub.points[0]] : sub.points;
        for (let k = 0; k + 1 < pts.length; k++) strokeSegment(hits, n, pts[k], pts[k + 1], halfWidth);
      }
    } else {
      fillNonzero(hits, n, subs);
    }
  }
  const out = new Uint8Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let sum = 0;
      for (let sy = 0; sy < SUPERSAMPLE; sy++) {
        for (let sx = 0; sx < SUPERSAMPLE; sx++) sum += hits[(y * SUPERSAMPLE + sy) * n + x * SUPERSAMPLE + sx];
      }
      out[y * size + x] = Math.round((sum * 255) / (SUPERSAMPLE * SUPERSAMPLE));
    }
  }
  return out;
}

function strokeSegment(hits, n, [ax, ay], [bx, by], half) {
  const minX = Math.max(0, Math.floor(Math.min(ax, bx) - half)), maxX = Math.min(n - 1, Math.ceil(Math.max(ax, bx) + half));
  const minY = Math.max(0, Math.floor(Math.min(ay, by) - half)), maxY = Math.min(n - 1, Math.ceil(Math.max(ay, by) + half));
  const dx = bx - ax, dy = by - ay, length2 = dx * dx + dy * dy;
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const px = x + 0.5, py = y + 0.5;
      const t = length2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / length2));
      const ex = ax + t * dx - px, ey = ay + t * dy - py;
      if (ex * ex + ey * ey <= half * half) hits[y * n + x] = 1;
    }
  }
}

function fillNonzero(hits, n, subs) {
  const edges = [];
  for (const sub of subs) {
    const pts = sub.points;
    for (let k = 0; k < pts.length; k++) edges.push([pts[k], pts[(k + 1) % pts.length]]);
  }
  for (let y = 0; y < n; y++) {
    const py = y + 0.5;
    const crossings = [];
    for (const [[ax, ay], [bx, by]] of edges) {
      if ((ay <= py && by > py) || (by <= py && ay > py)) {
        crossings.push([ax + ((py - ay) / (by - ay)) * (bx - ax), by > ay ? 1 : -1]);
      }
    }
    crossings.sort((a, b) => a[0] - b[0]);
    let winding = 0;
    for (let k = 0; k < crossings.length; k++) {
      const [x0, dir] = crossings[k];
      winding += dir;
      if (winding !== 0 && k + 1 < crossings.length) {
        const from = Math.max(0, Math.ceil(x0 - 0.5)), to = Math.min(n - 1, Math.floor(crossings[k + 1][0] - 0.5));
        for (let x = from; x <= to; x++) hits[y * n + x] = 1;
      }
    }
  }
}

module.exports = { rasterizeSvgCoverage };
