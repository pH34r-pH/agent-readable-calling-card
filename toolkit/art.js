/* ARCC decorative motifs: seeded, deterministic SVG fragments.
 * Works as a browser script (window.ARCCArt) and as CommonJS (require()).
 * Motifs are decoration only. They are always drawn before text and microprint.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.ARCCArt = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const MOTIFS = Object.freeze([
    "none", "orbit", "globe", "contours", "mountains", "horizon",
    "circuit", "waves", "constellation", "halftone", "rays"
  ]);

  const n = value => Number(value.toFixed(1));
  const o = value => Number(Math.max(0, Math.min(1, value)).toFixed(3));

  // mulberry32: small public-domain seeded generator.
  function random(seed) {
    let state = (seed + 0x6d2b79f5) >>> 0;
    return function () {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Original swallow silhouette, drawn for ARCC in a box from (6, 22) to (184, 197).
  const SWALLOW = "M 184 22 C 176 22 166 24 158 30 C 150 36 143 44 136 54 C 112 36 70 24 8 30 C 48 42 82 60 104 90 " +
    "C 94 101 82 110 68 117 C 50 126 30 139 6 160 C 34 150 56 144 76 140 C 66 153 52 172 44 197 C 64 176 82 157 100 142 " +
    "C 106 137 111 132 117 127 C 134 142 160 166 176 196 C 181 156 170 119 148 99 C 156 88 163 75 167 62 " +
    "C 172 56 176 49 175 41 C 177 34 180 28 184 22 Z";

  /* The swallow with its top-left box origin at (x, y). */
  function swallow(x, y, scale, color, attrs) {
    return "<path " + (attrs ? attrs + " " : "") + 'transform="translate(' + n(x) + " " + n(y) + ") scale(" + Number(scale.toFixed(4)) +
      ')" d="' + SWALLOW + '" fill="' + color + '"/>';
  }

  const line = (x1, y1, x2, y2, color, width, alpha) =>
    '<line x1="' + n(x1) + '" y1="' + n(y1) + '" x2="' + n(x2) + '" y2="' + n(y2) +
    '" stroke="' + color + '" stroke-width="' + n(width) + '" stroke-opacity="' + o(alpha) + '"/>';
  const dot = (x, y, r, color, alpha) =>
    '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + n(r) + '" fill="' + color + '" fill-opacity="' + o(alpha) + '"/>';
  const stroke = (d, color, width, alpha) =>
    '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + n(width) + '" stroke-opacity="' + o(alpha) + '"/>';
  const fill = (d, color, alpha) => '<path d="' + d + '" fill="' + color + '" fill-opacity="' + o(alpha) + '"/>';
  const polyline = points => points.map((p, i) => (i ? "L" : "M") + n(p[0]) + " " + n(p[1])).join(" ");

  // Each motif draws into a box of width w and height h with its origin at 0,0.
  const DRAW = {
    none: () => [],

    orbit({ w, h, k, color, a, rng }) {
      const cx = w * (0.55 + rng() * 0.15), cy = h * (0.42 + rng() * 0.16), out = [];
      const base = Math.min(w, h) * 0.108, tilt = -35 + rng() * 25;
      for (let i = 0; i < 7; i++) {
        const rx = base * (1 + i * 0.52), ry = rx * (0.38 + rng() * 0.06);
        out.push('<ellipse cx="' + n(cx) + '" cy="' + n(cy) + '" rx="' + n(rx) + '" ry="' + n(ry) +
          '" transform="rotate(' + n(tilt) + " " + n(cx) + " " + n(cy) + ')" fill="none" stroke="' + color +
          '" stroke-width="' + n((i % 3 === 0 ? 2.6 : 1.4) * k) + '" stroke-opacity="' + o(a * (0.85 - i * 0.08)) + '"/>');
        const angle = rng() * Math.PI * 2, rot = tilt * Math.PI / 180;
        const px = rx * Math.cos(angle), py = ry * Math.sin(angle);
        out.push(dot(cx + px * Math.cos(rot) - py * Math.sin(rot), cy + px * Math.sin(rot) + py * Math.cos(rot),
          (3 + rng() * 7) * k, color, a));
      }
      out.push(dot(cx, cy, 16 * k, color, a), dot(cx, cy, 44 * k, color, a * 0.18));
      return out;
    },

    globe({ w, h, k, color, a, rng }) {
      const cx = w * 0.56, cy = h * 0.5, r = Math.min(w, h) * 0.46, step = 22 * k, out = [];
      const waves = Array.from({ length: 5 }, () => [2 + rng() * 5, 2 + rng() * 5, rng() * 6.28]);
      for (let y = -r; y <= r; y += step) {
        for (let x = -r; x <= r; x += step) {
          const d = Math.hypot(x, y) / r;
          if (d > 1) continue;
          const lat = Math.asin(y / r), lon = Math.asin(Math.max(-1, Math.min(1, x / (r * Math.cos(lat) || 1))));
          const land = waves.reduce((sum, v) => sum + Math.sin(v[0] * lon + v[2]) * Math.cos(v[1] * lat - v[2]), 0);
          if (land > 0.35) out.push(dot(cx + x, cy + y, 4.2 * k * (1 - d * 0.45), color, a * (1 - d * 0.5)));
        }
      }
      out.push('<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(r * 1.06) + '" fill="none" stroke="' + color +
        '" stroke-width="' + n(1.6 * k) + '" stroke-opacity="' + o(a * 0.6) + '"/>');
      out.push('<ellipse cx="' + n(cx) + '" cy="' + n(cy) + '" rx="' + n(r * 1.3) + '" ry="' + n(r * 0.34) +
        '" transform="rotate(-22 ' + n(cx) + " " + n(cy) + ')" fill="none" stroke="' + color + '" stroke-width="' +
        n(1.6 * k) + '" stroke-opacity="' + o(a * 0.7) + '"/>');
      return out;
    },

    contours({ w, h, k, color, a, rng }) {
      const out = [];
      for (const [cx, cy, count] of [[w * 0.66, h * 0.36, 13], [w * 0.16, h * 0.92, 8]]) {
        const harmonics = Array.from({ length: 4 }, (_, i) => [i + 2, rng() * 0.11 / (i * 0.6 + 1), rng() * 6.28]);
        for (let ring = 1; ring <= count; ring++) {
          const points = [];
          for (let s = 0; s <= 90; s++) {
            const t = s / 90 * Math.PI * 2;
            const wobble = harmonics.reduce((sum, v) => sum + v[1] * Math.sin(v[0] * t + v[2] + ring * 0.13), 0);
            const r = ring * Math.min(w, h) * 0.062 * (1 + wobble);
            points.push([cx + r * Math.cos(t) * 1.25, cy + r * Math.sin(t)]);
          }
          out.push(stroke(polyline(points) + " Z", color, (ring % 5 === 0 ? 3 : 1.4) * k, a * 0.75));
        }
      }
      return out;
    },

    mountains({ w, h, k, color, a, rng }) {
      const out = [dot(w * (0.62 + rng() * 0.2), h * 0.16, Math.min(w, h) * 0.1, color, a * 0.5)];
      for (let layer = 0; layer < 4; layer++) {
        const base = h * (0.54 + layer * 0.13), rise = h * (0.5 - layer * 0.12);
        // Alternate summits and saddles, then roughen each flank by midpoint displacement.
        let heights = Array.from({ length: 9 }, (_, i) => base - (i % 2 ? rise * (0.35 + rng() * 0.65) : rng() * rise * 0.18));
        for (let level = 0, spread = rise * 0.2; level < 4; level++, spread *= 0.52) {
          const next = [heights[0]];
          for (let i = 1; i < heights.length; i++) next.push((heights[i - 1] + heights[i]) / 2 + (rng() - 0.5) * spread, heights[i]);
          heights = next;
        }
        const points = heights.map((y, i) => [i / (heights.length - 1) * w, y]);
        out.push(fill(polyline(points) + " L" + n(w) + " " + n(h) + " L0 " + n(h) + " Z", color, a * (0.2 + layer * 0.15)));
        if (layer === 3) {
          let trees = "";
          for (let x = 0; x < w; x += (18 + rng() * 24) * k) {
            const ground = heights[Math.min(heights.length - 1, Math.round(x / w * (heights.length - 1)))];
            const tall = (36 + rng() * 74) * k, half = tall * 0.24;
            // Three stacked boughs read as a fir at card size.
            for (let bough = 0; bough < 3; bough++) {
              const top = ground - tall + bough * tall * 0.24, width = half * (0.55 + bough * 0.3);
              trees += "M" + n(x) + " " + n(top) + " L" + n(x + width) + " " + n(top + tall * 0.5) + " L" + n(x - width) + " " + n(top + tall * 0.5) + " Z ";
            }
          }
          out.push(fill(trees.trim(), color, a * 0.75));
        }
      }
      return out;
    },

    horizon({ w, h, k, color, a, rng }) {
      const out = [], horizon = h * 0.6, cx = w * (0.64 + rng() * 0.12), r = Math.min(w * 0.3, horizon * 0.94);
      // Sun: horizontal slices of a half disc, with slits that widen toward the horizon.
      const edge = y => Math.sqrt(Math.max(0, r * r - Math.pow(horizon - y, 2)));
      for (let y = horizon - r, gap = 2 * k; y < horizon - 4 * k;) {
        const end = Math.min(y + 34 * k, horizon), side = [];
        for (let i = 0; i <= 6; i++) side.push(y + (end - y) * i / 6);
        const points = side.map(v => [cx + edge(v), v]).concat(side.slice().reverse().map(v => [cx - edge(v), v]));
        out.push(fill(polyline(points) + " Z", color, a * 0.85));
        y = end + gap;
        gap += 2.4 * k;
      }
      out.push(line(0, horizon, w, horizon, color, 4 * k, a));
      for (let i = 1; i <= 8; i++) {
        const y = horizon + (h - horizon) * Math.pow(i / 8.4, 1.8);
        out.push(line(0, y, w, y, color, 2 * k, a * 0.7));
      }
      for (let i = -14; i <= 14; i++) {
        // End each perspective line at the box edge; far off-box geometry upsets rasterizers.
        const x0 = w / 2 + i * w * 0.035, x1 = w / 2 + i * w * 0.2;
        const t = x1 < 0 ? (0 - x0) / (x1 - x0) : x1 > w ? (w - x0) / (x1 - x0) : 1;
        out.push(line(x0, horizon, x0 + (x1 - x0) * t, horizon + (h - horizon) * t, color, 2 * k, a * 0.7));
      }
      return out;
    },

    circuit({ w, h, k, color, a, rng }) {
      const out = [], grid = 44 * k;
      for (let i = 0; i < 26; i++) {
        let x = Math.round((w * (0.15 + rng() * 0.85)) / grid) * grid, y = Math.round(rng() * h / grid) * grid;
        const points = [[x, y]];
        for (let s = 0; s < 4; s++) {
          const run = (1 + Math.floor(rng() * 4)) * grid;
          if (s % 2 === 0) x += rng() < 0.7 ? run : -run;
          else { const dy = (rng() < 0.5 ? -1 : 1) * grid; x += grid; y += dy; }
          points.push([x, y]);
        }
        const alpha = a * (0.35 + rng() * 0.65);
        out.push(stroke(polyline(points), color, 2.4 * k, alpha), dot(points[0][0], points[0][1], 7 * k, color, alpha));
        out.push('<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + n(8 * k) + '" fill="none" stroke="' + color +
          '" stroke-width="' + n(2.4 * k) + '" stroke-opacity="' + o(alpha) + '"/>');
      }
      return out;
    },

    waves({ w, h, k, color, a, rng }) {
      const out = [], phase = rng() * 6.28, freq = 1.2 + rng() * 1.4;
      for (let i = 0; i < 24; i++) {
        const points = [];
        for (let s = 0; s <= 80; s++) {
          const t = s / 80;
          const y = h * (0.12 + i * 0.033) + Math.sin(t * freq * 6.28 + phase + i * 0.19) * h * 0.09 * Math.sin(t * 3.14) +
            Math.sin(t * 11 + i * 0.4 + phase) * h * 0.016;
          points.push([t * w, y]);
        }
        out.push(stroke(polyline(points), color, (i % 6 === 0 ? 3 : 1.4) * k, a * (0.3 + 0.6 * Math.sin((i + 1) / 25 * 3.14))));
      }
      return out;
    },

    constellation({ w, h, k, color, a, rng }) {
      const points = Array.from({ length: 56 }, () => [w * (0.08 + rng() * 0.9), h * (0.05 + rng() * 0.9)]);
      const out = [];
      for (let i = 0; i < points.length; i++) {
        for (let j = i + 1; j < points.length; j++) {
          const d = Math.hypot(points[i][0] - points[j][0], points[i][1] - points[j][1]) / Math.min(w, h);
          if (d < 0.19) out.push(line(points[i][0], points[i][1], points[j][0], points[j][1], color, 1.5 * k, a * (0.7 - d * 2.6)));
        }
      }
      for (const [x, y] of points) out.push(dot(x, y, (2.5 + rng() * 5) * k, color, a));
      for (let i = 0; i < 90; i++) out.push(dot(rng() * w, rng() * h, (0.8 + rng() * 1.6) * k, color, a * 0.6));
      return out;
    },

    halftone({ w, h, k, color, a, rng }) {
      const out = [], step = 34 * k, fx = w * (0.82 + rng() * 0.18), fy = h * rng() * 0.3;
      const reach = Math.hypot(w, h) * 0.72;
      for (let row = 0; row * step < h; row++) {
        for (let x = (row % 2) * step / 2; x < w; x += step) {
          const power = 1 - Math.hypot(x - fx, row * step - fy) / reach;
          if (power > 0.08) out.push(dot(x, row * step, step * 0.46 * power, color, a * 0.8));
        }
      }
      return out;
    },

    rays({ w, h, k, color, a, rng }) {
      const out = [], cx = w, cy = h * (0.9 + rng() * 0.1), reach = Math.hypot(w, h);
      for (let i = 0; i < 26; i++) {
        const t0 = Math.PI + i * (Math.PI / 2) / 26, t1 = t0 + (Math.PI / 2) / 26 * (0.25 + rng() * 0.45);
        out.push(fill("M" + n(cx) + " " + n(cy) + " L" + n(cx + reach * Math.cos(t0)) + " " + n(cy + reach * Math.sin(t0)) +
          " L" + n(cx + reach * Math.cos(t1)) + " " + n(cy + reach * Math.sin(t1)) + " Z", color, a * (i % 2 ? 0.22 : 0.42)));
      }
      for (let i = 1; i <= 4; i++) {
        out.push('<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(i * reach * 0.13) + '" fill="none" stroke="' + color +
          '" stroke-width="' + n(2 * k) + '" stroke-opacity="' + o(a * 0.5) + '"/>');
      }
      return out;
    }
  };

  /* Draw a motif clipped to box {x, y, w, h}. color must already be validated. */
  function drawMotif(id, box, options) {
    const marks = DRAW[id]({ w: box.w, h: box.h, k: options.k, color: options.color, a: options.intensity, rng: random(options.seed) });
    if (!marks.length) return "";
    return '<svg x="' + n(box.x) + '" y="' + n(box.y) + '" width="' + n(box.w) + '" height="' + n(box.h) + '">' + marks.join("") + "</svg>";
  }

  return { MOTIFS, drawMotif, random, swallow };
});
