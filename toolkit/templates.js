/* ARCC card templates: layouts and palettes.
 * Works as a browser script (window.ARCCTemplates) and as CommonJS (require()).
 *
 * A layout returns the decoration, the motif box, the identity text and where the
 * microprint carriers go. It never draws the microprint itself: arcc.js does that
 * last, so no layout can cover or fade the bootstrap.
 */
(function (root, factory) {
  const node = typeof module === "object" && module.exports;
  const api = node
    ? factory(require("./metrics.js"), require("./art.js"))
    : factory(root.ARCCMetrics, root.ARCCArt);
  if (node) module.exports = api;
  else root.ARCCTemplates = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (METRICS, Art) {
  "use strict";

  const SANS = "'DejaVu Sans', Verdana, sans-serif";
  const SERIF = "'DejaVu Serif', Georgia, serif";
  // Browsers without DejaVu ignore font-stretch on fallbacks, so name narrower faces.
  const CONDENSED = "'DejaVu Sans Condensed', 'DejaVu Sans', 'Arial Narrow', Arial, sans-serif";
  const FACES = {
    sans: { family: SANS, metrics: "sans" },
    sansBold: { family: SANS, metrics: "sansBold", weight: 700 },
    condensed: { family: CONDENSED, metrics: "condensed", weight: 700, stretch: "condensed" },
    light: { family: SANS, metrics: "light", weight: 200 },
    serif: { family: SERIF, metrics: "serif" },
    serifBold: { family: SERIF, metrics: "serifBold", weight: 700 },
    serifItalic: { family: SERIF, metrics: "serifItalic", style: "italic" }
  };
  const DISPLAY_FACE = { sans: "sansBold", condensed: "condensed", light: "light", serif: "serifBold" };

  const n = value => Number(value.toFixed(2));

  function escapeXml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }

  // Estimated advance of a string in em. Unknown characters are assumed wide.
  function advance(value, metrics) {
    let total = 0;
    for (const char of value) {
      const code = char.codePointAt(0);
      if (code >= 32 && code <= 126) total += METRICS[metrics][code - 32];
      else if (char === "·") total += 380;
      else total += code >= 0x2e80 ? 1050 : 850;
    }
    return total / 1000;
  }

  /* One line of identity text, set smaller if it would exceed options.max. */
  function text(value, faceName, options) {
    if (!value) return "";
    const face = FACES[faceName];
    const tracking = options.tracking || 0;
    const perSize = advance(value, face.metrics) + tracking * Array.from(value).length;
    let size = options.size;
    if (options.max && perSize * size > options.max) size = options.max / perSize;
    return '<text x="' + n(options.x) + '" y="' + n(options.y) + '" fill="' + options.fill + '" font-family="' + escapeXml(face.family) + '"' +
      (face.weight ? ' font-weight="' + face.weight + '"' : "") +
      (face.stretch ? ' font-stretch="' + face.stretch + '"' : "") +
      (face.style ? ' font-style="' + face.style + '"' : "") +
      ' font-size="' + n(size) + '"' +
      (tracking ? ' letter-spacing="' + n(tracking * size) + '"' : "") +
      (options.anchor ? ' text-anchor="' + options.anchor + '"' : "") +
      ">" + escapeXml(value) + "</text>";
  }

  // One size for a group of lines: the largest at which the widest of them fits.
  function groupSize(lines, faceName, size, max) {
    return lines.reduce((least, line) => Math.min(least, max / advance(line, FACES[faceName].metrics)), size);
  }

  const rect = (x, y, w, h, attrs) => '<rect x="' + n(x) + '" y="' + n(y) + '" width="' + n(w) + '" height="' + n(h) + '" ' + attrs + "/>";
  const circle = (x, y, r, attrs) => '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + n(r) + '" ' + attrs + "/>";
  const rule = (x1, y1, x2, y2, color, width) =>
    '<line x1="' + n(x1) + '" y1="' + n(y1) + '" x2="' + n(x2) + '" y2="' + n(y2) + '" stroke="' + color + '" stroke-width="' + n(width) + '"/>';

  function initials(identity) {
    if (identity.monogram) return identity.monogram;
    return identity.name.split(/\s+/).filter(Boolean).slice(0, 3).map(word => Array.from(word)[0]).join("").toUpperCase();
  }

  // The monogram, or the swallow mark centered on (cx, cy) with the given width.
  function mark(c, cx, cy, width, color, type) {
    if (c.id.emblem === "swallow") {
      const scale = width / 178;
      return Art.swallow(cx - 95 * scale, cy - 109.5 * scale, scale, color, 'data-arcc="emblem"');
    }
    return text(initials(c.id), type.face, type);
  }

  // Blend two opaque hexadecimal colors.
  function blend(first, second, amount) {
    const parts = color => {
      const hex = color.length === 4 ? Array.from(color.slice(1), v => v + v).join("") : color.slice(1);
      return [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16));
    };
    const a = parts(first), b = parts(second);
    return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * amount).toString(16).padStart(2, "0")).join("");
  }

  const panel = (c, x, y, w, h) => '<rect data-arcc="panel" x="' + n(x) + '" y="' + n(y) + '" width="' + n(w) + '" height="' + n(h) +
    '" rx="' + n(22 * c.k) + '" stroke="' + c.t.accent + '" stroke-width="' + n(2.5 * c.k) + '" fill="' + c.t.background + '"/>';
  const fullArt = (c, fill) => '<rect data-arcc="full-art" x="0" y="0" width="' + c.w + '" height="' + c.h + '" fill="' + fill + '"/>';

  // Identity text of a full-art card: a name block in one panel and the disclosure in another.
  function panelled(c, box, lines) {
    const { k, w, h, t, id } = c, pad = 60 * k, x = box.x + pad, max = box.w - 2 * pad;
    const column = groupSize(id.details, c.body, 34 * k, max);
    const labelSize = 30 * k, labelWidth = (advance(id.label, "sans") + 0.08 * Array.from(id.label).length) * labelSize;
    const tag = { x: w - 100 * k - labelWidth - 100 * k, y: h - 196 * k, w: labelWidth + 100 * k, h: 104 * k };
    return {
      panels: [panel(c, box.x, box.y, box.w, box.h), panel(c, tag.x, tag.y, tag.w, tag.h)],
      text: [
        text(id.name, c.display, { x: x - 3 * k, y: box.y + lines.name * k, size: 108 * k, fill: t.foreground, max }),
        text(id.role, c.body, { x, y: box.y + lines.role * k, size: 46 * k, fill: t.muted, max }),
        text(id.organization, c.body, { x, y: box.y + lines.organization * k, size: 40 * k, fill: t.foreground, max }),
        text(id.tagline, c.italic, { x, y: box.y + lines.tagline * k, size: 34 * k, fill: t.muted, max }),
        ...id.details.map((value, i) => text(value, c.body, { x, y: box.y + (lines.details + i * 46) * k, size: column, fill: t.foreground })),
        text(id.label, "sans", { x: tag.x + 50 * k, y: tag.y + 63 * k, size: labelSize, fill: t.muted, tracking: 0.08 })
      ]
    };
  }

  // Everything a layout needs, in canvas pixels. k scales the 2100 px reference design.
  function context(config) {
    const w = config.canvas.width, h = config.canvas.height;
    const k = Math.min(w / 2100, h / 1200);
    const t = config.theme;
    const display = DISPLAY_FACE[t.display];
    const body = t.text === "serif" ? "serif" : "sans";
    const italic = t.text === "serif" ? "serifItalic" : "sans";
    return { w, h, k, t, id: config.identity, display, body, italic, config };
  }

  const bottomLine = (c, inset, rise) => ({ type: "line", y: c.h - rise * c.k, x0: inset * c.k, x1: c.w - inset * c.k });
  const topLine = (c, inset, drop) => ({ type: "line", y: drop * c.k, x0: inset * c.k, x1: c.w - inset * c.k });

  function palette(name, background, foreground, muted, accent, ink, bar) {
    return { name, theme: { background, foreground, muted, accent }, microprint: { ink, bar } };
  }

  const TEMPLATES = [
    {
      id: "slate", name: "Slate", description: "Modern dark card with a left-aligned name and a bottom-edge rule.",
      fonts: { display: "sans", text: "sans" }, art: { motif: "orbit", seed: 7, intensity: 0.6 },
      palettes: [
        palette("Graphite", "#101319", "#f4f5f7", "#bfc7d5", "#6f9cff", "#0b0d11", "#c3cbd8"),
        palette("Oxblood", "#1c0f12", "#fbf1ec", "#d9bfb8", "#e0654f", "#1c0f12", "#e3c9c2"),
        palette("Paper", "#f6f4ef", "#171a20", "#4b5260", "#b4471f", "#ffffff", "#343b48")
      ],
      layout(c) {
        const { k, w, h, t, id } = c, x = 150 * k, max = w * 0.6;
        const details = id.details.map((line, i) => text(line, c.body, { x, y: h - (372 - i * 66) * k, size: groupSize(id.details, c.body, 44 * k, max), fill: t.foreground }));
        return {
          art: { x: w * 0.5, y: 0, w: w * 0.5, h: h - 150 * k },
          decor: [rect(x, 236 * k, 110 * k, 12 * k, 'fill="' + t.accent + '"')],
          text: [
            text(id.name, c.display, { x: x - 5 * k, y: 424 * k, size: 140 * k, fill: t.foreground, max: w - 300 * k, tracking: 0.01 }),
            text(id.role, c.body, { x, y: 532 * k, size: 54 * k, fill: t.muted, max, tracking: 0.08 }),
            text(id.organization, c.body, { x, y: 616 * k, size: 46 * k, fill: t.foreground, max }),
            text(id.tagline, c.italic, { x, y: 720 * k, size: 40 * k, fill: t.muted, max }),
            ...details,
            text(id.label, "sans", { x, y: h - 140 * k, size: 30 * k, fill: t.muted, tracking: 0.08 })
          ],
          carriers: [bottomLine(c, 110, 68), topLine(c, 110, 68)]
        };
      }
    },
    {
      id: "arc", name: "Arc", description: "The signature ARCC curve, with the bootstrap set into the arc itself.",
      fonts: { display: "sans", text: "sans" }, art: { motif: "none", seed: 3, intensity: 0.5 },
      palettes: [
        palette("Midnight", "#101319", "#f4f5f7", "#bfc7d5", "#d6dbe3", "#101319", "#d6dbe3"),
        palette("Deep sea", "#06222b", "#eefaf8", "#a9d3d0", "#49c6b8", "#052027", "#a6e1da"),
        palette("Daylight", "#fbfbf9", "#14171d", "#4a515e", "#2457c5", "#ffffff", "#2457c5")
      ],
      layout(c) {
        const { k, w, h, t, id, config } = c, x = 170 * k, right = w - 170 * k;
        const details = id.details.map((line, i) => text(line, c.body, { x: right, y: h - (330 - i * 64) * k, size: groupSize(id.details, c.body, 42 * k, w * 0.36), fill: t.foreground, anchor: "end" }));
        const arc = config.arc;
        return {
          art: { x: 0, y: 0, w, h },
          decor: [],
          text: [
            text(id.name, c.display, { x: x - 6 * k, y: 340 * k, size: 132 * k, fill: t.foreground, max: w * 0.66, tracking: 0.01 }),
            text(id.role, c.body, { x, y: 446 * k, size: 52 * k, fill: t.muted, max: w * 0.5, tracking: 0.1 }),
            text(id.organization, c.body, { x, y: 524 * k, size: 44 * k, fill: t.foreground, max: w * 0.42 }),
            text(id.tagline, c.italic, { x, y: 598 * k, size: 36 * k, fill: t.muted, max: w * 0.42 }),
            ...details,
            text(id.label, "sans", { x, y: h - 150 * k, size: 30 * k, fill: t.muted, tracking: 0.08 })
          ],
          carriers: [{ type: "curve", points: [arc.start, arc.c1, arc.c2, arc.end], endDot: 9 * k }, bottomLine(c, 110, 64)]
        };
      }
    },
    {
      id: "classic", name: "Classic", description: "Centered engraved-stationery card with a monogram and a double frame.",
      fonts: { display: "serif", text: "serif" }, art: { motif: "rays", seed: 11, intensity: 0.12 },
      palettes: [
        palette("Ivory", "#f7f2e7", "#1f1b16", "#5a5045", "#9a7432", "#f7f2e7", "#3d352b"),
        palette("Navy", "#101b30", "#f3ecd9", "#c9bfa4", "#c9a24b", "#101b30", "#d8c999"),
        palette("Bottle green", "#10291f", "#f1efe4", "#bdcbbd", "#b99b5a", "#10291f", "#d5cdb0")
      ],
      layout(c) {
        const { k, w, h, t, id, config } = c, cx = w / 2, bar = config.microprint.bar;
        const inner = 70 * k, outer = 50 * k, max = w - 440 * k;
        const frame = [
          rect(outer, outer, w - 2 * outer, h - 2 * outer, 'fill="none" stroke="' + t.accent + '" stroke-width="' + n(3 * k) + '"'),
          rule(inner, inner, inner, h - inner, bar, 2 * k),
          rule(w - inner, inner, w - inner, h - inner, bar, 2 * k),
          config.microprint.copies === 2 ? "" : rule(inner, inner, w - inner, inner, bar, 2 * k),
          circle(cx, 240 * k, 94 * k, 'fill="none" stroke="' + t.accent + '" stroke-width="' + n(3 * k) + '"'),
          circle(cx, 240 * k, 81 * k, 'fill="none" stroke="' + t.accent + '" stroke-width="' + n(1.2 * k) + '"'),
          rule(cx - 330 * k, 660 * k, cx - 34 * k, 660 * k, t.accent, 2 * k),
          rule(cx + 34 * k, 660 * k, cx + 330 * k, 660 * k, t.accent, 2 * k),
          '<path d="M ' + n(cx) + " " + n(646 * k) + " l " + n(14 * k) + " " + n(14 * k) + " l " + n(-14 * k) + " " + n(14 * k) + " l " + n(-14 * k) + " " + n(-14 * k) + ' Z" fill="' + t.accent + '"/>'
        ];
        return {
          art: { x: inner, y: inner, w: w - 2 * inner, h: h - 2 * inner },
          decor: frame,
          text: [
            mark(c, cx, 240 * k, 122 * k, t.foreground, { face: c.display, x: cx, y: 265 * k, size: 72 * k, fill: t.foreground, max: 130 * k, anchor: "middle" }),
            text(id.name, c.display, { x: cx, y: 494 * k, size: 118 * k, fill: t.foreground, max, anchor: "middle", tracking: 0.05 }),
            text(id.role, c.italic, { x: cx, y: 592 * k, size: 52 * k, fill: t.muted, max, anchor: "middle" }),
            text(id.organization, c.body, { x: cx, y: 762 * k, size: 48 * k, fill: t.foreground, max, anchor: "middle", tracking: 0.12 }),
            text(id.tagline, c.italic, { x: cx, y: 842 * k, size: 38 * k, fill: t.muted, max, anchor: "middle" }),
            text(id.details.join("  ·  "), c.body, { x: cx, y: h - 238 * k, size: 40 * k, fill: t.foreground, max, anchor: "middle" }),
            text(id.label, "sans", { x: cx, y: h - 150 * k, size: 30 * k, fill: t.muted, anchor: "middle", tracking: 0.08 })
          ],
          carriers: [bottomLine(c, 70, 70), topLine(c, 70, 70)]
        };
      }
    },
    {
      id: "corpo", name: "Corporate", description: "Swiss grid with a color block, monogram and aligned contact column.",
      fonts: { display: "condensed", text: "sans" }, art: { motif: "halftone", seed: 5, intensity: 0.4 },
      palettes: [
        palette("Cobalt", "#ffffff", "#12151c", "#49515f", "#1f4fd1", "#ffffff", "#28303d"),
        palette("Signal", "#f4f4f2", "#161616", "#4d4d4d", "#e2461b", "#f4f4f2", "#262626"),
        palette("Carbon", "#15171b", "#f5f6f8", "#b4bcc8", "#2fbf8f", "#15171b", "#c5ccd6")
      ],
      layout(c) {
        const { k, w, h, t, id } = c, block = 600 * k, x = 720 * k, max = w - x - 130 * k;
        const details = id.details.map((line, i) => rect(x, (784 + i * 76) * k, 20 * k, 20 * k, 'fill="' + t.accent + '"') +
          text(line, c.body, { x: x + 52 * k, y: (810 + i * 76) * k, size: groupSize(id.details, c.body, 44 * k, max - 52 * k), fill: t.foreground }));
        return {
          art: { x: 0, y: 0, w: block, h },
          artColor: t.background,
          under: [rect(0, 0, block, h, 'fill="' + t.accent + '"')],
          decor: [rule(x, 628 * k, w - 130 * k, 628 * k, t.foreground, 3 * k)],
          text: [
            mark(c, block / 2, 600 * k, 400 * k, t.background, { face: c.display, x: block / 2, y: 680 * k, size: 220 * k, fill: t.background, max: block - 140 * k, anchor: "middle" }),
            text(id.name, c.display, { x: x - 4 * k, y: 336 * k, size: 144 * k, fill: t.foreground, max }),
            text(id.role, c.body, { x, y: 440 * k, size: 52 * k, fill: t.muted, max }),
            text(id.organization, c.display, { x, y: 560 * k, size: 56 * k, fill: t.foreground, max, tracking: 0.08 }),
            text(id.tagline, c.italic, { x, y: 708 * k, size: 38 * k, fill: t.muted, max }),
            ...details,
            text(id.label, "sans", { x, y: h - 142 * k, size: 30 * k, fill: t.muted, tracking: 0.08 })
          ],
          carriers: [bottomLine(c, 110, 62), topLine(c, 110, 62)]
        };
      }
    },
    {
      id: "neon", name: "Neon", description: "Synthwave card with a sliced sun, perspective grid and glowing rules.",
      fonts: { display: "condensed", text: "sans" }, art: { motif: "horizon", seed: 21, intensity: 0.7 },
      palettes: [
        palette("Magenta dusk", "#120822", "#fdf4ff", "#d7bdf2", "#ff3fa4", "#120822", "#7ff6ff"),
        palette("Acid", "#07110c", "#f1fff3", "#b4dcbc", "#7dff6a", "#07110c", "#a9ff9c"),
        palette("Ultraviolet", "#0b0b2a", "#f4f3ff", "#bcbaf0", "#7b6cff", "#0b0b2a", "#ffd166")
      ],
      layout(c) {
        const { k, w, h, t, id } = c, x = 140 * k, right = w - 140 * k, top = 590 * k;
        const details = id.details.map((line, i) => text(line, c.body, { x: right, y: (150 + i * 66) * k, size: groupSize(id.details, c.body, 40 * k, w * 0.28), fill: t.foreground, anchor: "end" }));
        const glow = [26, 16, 8].map((width, i) => '<line x1="' + n(x) + '" y1="' + n(458 * k) + '" x2="' + n(x + 720 * k) + '" y2="' + n(458 * k) +
          '" stroke="' + t.accent + '" stroke-width="' + n(width * k) + '" stroke-opacity="' + [0.12, 0.25, 1][i] + '"/>');
        return {
          art: { x: 0, y: top, w, h: h - top - 150 * k },
          decor: glow,
          text: [
            text(id.label, "sans", { x, y: 140 * k, size: 30 * k, fill: t.muted, tracking: 0.08 }),
            text(id.name, c.display, { x: x - 4 * k, y: 406 * k, size: 156 * k, fill: t.foreground, max: w - 280 * k, tracking: 0.03 }),
            text(id.role, c.body, { x, y: 546 * k, size: 52 * k, fill: t.muted, max: w * 0.6, tracking: 0.14 }),
            text(id.organization, c.body, { x, y: h - 106 * k, size: 42 * k, fill: t.foreground, max: w * 0.4 }),
            text(id.tagline, c.italic, { x: right, y: h - 106 * k, size: 38 * k, fill: t.muted, max: w * 0.45, anchor: "end" }),
            ...details
          ],
          carriers: [bottomLine(c, 110, 52), topLine(c, 110, 56)]
        };
      }
    },
    {
      id: "cascadia", name: "Cascadia", description: "Pacific Northwest ridgelines and evergreens under an open sky.",
      fonts: { display: "serif", text: "sans" }, art: { motif: "mountains", seed: 19, intensity: 0.75 },
      palettes: [
        palette("Fog", "#e8eeec", "#10251f", "#3d5850", "#2f6355", "#f2f6f5", "#17342c"),
        palette("Nightfall", "#0d1b24", "#eef6f4", "#aac4c4", "#4d8f86", "#0d1b24", "#b9d8d3"),
        palette("Alpenglow", "#fbeee6", "#2a1a28", "#634a5c", "#8a4a6b", "#fbeee6", "#3b2438")
      ],
      layout(c) {
        const { k, w, h, t, id } = c, x = 140 * k, right = w - 140 * k, top = 640 * k, foot = 176 * k;
        const details = id.details.map((line, i) => text(line, c.body, { x: right, y: (168 + i * 64) * k, size: groupSize(id.details, c.body, 40 * k, w * 0.28), fill: t.foreground, anchor: "end" }));
        return {
          art: { x: 0, y: top, w, h: h - top - foot },
          decor: [rect(0, h - foot, w, foot, 'fill="' + t.background + '"')],
          text: [
            text(id.name, c.display, { x: x - 4 * k, y: 424 * k, size: 128 * k, fill: t.foreground, max: w - 280 * k }),
            text(id.role, c.body, { x, y: 524 * k, size: 50 * k, fill: t.muted, max: w * 0.6, tracking: 0.08 }),
            text(id.organization, c.body, { x, y: 598 * k, size: 42 * k, fill: t.foreground, max: w * 0.6 }),
            text(id.tagline, c.italic, { x, y: 662 * k, size: 36 * k, fill: t.muted, max: w * 0.5 }),
            text(id.label, "sans", { x, y: 168 * k, size: 30 * k, fill: t.muted, tracking: 0.08 }),
            ...details
          ],
          carriers: [bottomLine(c, 110, 88), topLine(c, 110, 70)]
        };
      }
    },
    {
      id: "plate", name: "Nameplate", description: "Engraved nameplate on a dark field with a dotted globe.",
      fonts: { display: "serif", text: "serif" }, art: { motif: "globe", seed: 42, intensity: 0.55 },
      palettes: [
        palette("Brushed steel", "#232a33", "#e6eaef", "#b6c0cc", "#a9b8c8", "#161b22", "#cfd7e0"),
        palette("Brass", "#1d1810", "#efe3c4", "#c7b78f", "#c9a24b", "#1d1810", "#dcc88f"),
        palette("Copper", "#171d1f", "#f0d9cb", "#c5aa9c", "#d18a63", "#171d1f", "#e5bda6")
      ],
      layout(c) {
        const { k, w, h, t, id } = c, cx = w / 2, px = 350 * k, pw = w - 2 * px, py = 320 * k, ph = 476 * k, max = pw - 100 * k;
        const details = id.details.map((line, i) => text(line, c.body, { x: 150 * k, y: h - (310 - i * 58) * k, size: groupSize(id.details, c.body, 38 * k, w * 0.5), fill: t.foreground }));
        const cut = 44 * k, a = 56 * k;
        const frame = '<path d="M ' + n(a + cut) + " " + n(a) + " H " + n(w - a - cut) + " L " + n(w - a) + " " + n(a + cut) + " V " + n(h - a - cut - 40 * k) +
          " L " + n(w - a - cut) + " " + n(h - a - 40 * k) + " H " + n(a + cut) + " L " + n(a) + " " + n(h - a - cut - 40 * k) + " V " + n(a + cut) +
          ' Z" fill="none" stroke="' + t.accent + '" stroke-width="' + n(3 * k) + '"/>';
        return {
          art: { x: w * 0.55, y: 60 * k, w: w * 0.42, h: h * 0.62 },
          decor: [
            frame,
            rect(px - 14 * k, py - 14 * k, pw + 28 * k, ph + 28 * k, 'fill="' + t.background + '" stroke="' + t.accent + '" stroke-width="' + n(2 * k) + '"'),
            rect(px, py, pw, ph, 'rx="' + n(10 * k) + '" fill="' + t.foreground + '"'),
            rule(cx - 360 * k, py + 316 * k, cx + 360 * k, py + 316 * k, t.background, 2 * k),
            circle(196 * k, 196 * k, 84 * k, 'fill="none" stroke="' + t.accent + '" stroke-width="' + n(4 * k) + '"')
          ],
          text: [
            mark(c, 196 * k, 196 * k, 128 * k, t.foreground, { face: c.display, x: 196 * k, y: 220 * k, size: 68 * k, fill: t.foreground, max: 128 * k, anchor: "middle" }),
            text(id.tagline, c.body, { x: 320 * k, y: 208 * k, size: 36 * k, fill: t.muted, max: w * 0.34 }),
            text(id.name, c.display, { x: cx, y: py + 168 * k, size: 114 * k, fill: t.background, max, anchor: "middle", tracking: 0.08 }),
            text(id.role, c.body, { x: cx, y: py + 264 * k, size: 50 * k, fill: t.background, max, anchor: "middle" }),
            text(id.organization, c.body, { x: cx, y: py + 406 * k, size: 44 * k, fill: t.background, max, anchor: "middle" }),
            ...details,
            text(id.label, "sans", { x: w - 150 * k, y: h - 152 * k, size: 30 * k, fill: t.muted, anchor: "end", tracking: 0.08 })
          ],
          carriers: [bottomLine(c, 110, 56), topLine(c, 110, 56)]
        };
      }
    },
    {
      id: "flight", name: "Flight", description: "Full-art swallow over layered ridges; the bootstrap is the flight trail.",
      fonts: { display: "serif", text: "sans" }, art: { motif: "none", seed: 8, intensity: 0.5 },
      palettes: [
        palette("Blue hour", "#0b1a33", "#f2f6ff", "#b8c7e6", "#4f8cff", "#0b1a33", "#cfe0ff"),
        palette("Ember dusk", "#241226", "#fff3ea", "#e3c4cf", "#ff7a59", "#241226", "#ffd9c2"),
        palette("Morning mist", "#eef3f8", "#0f1d33", "#3f5173", "#2f6fd6", "#ffffff", "#1c3a6b")
      ],
      layout(c) {
        const { k, w, h, t, config } = c, rng = Art.random(config.art.seed);
        const right = value => w - (2100 - value) * k, low = value => h - (1200 - value) * k;
        const horizon = low(900);
        const art = [
          '<defs><linearGradient id="arcc-sky" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0" stop-color="' + t.background + '"/><stop offset="0.48" stop-color="' + blend(t.background, t.accent, 0.42) + '"/>' +
            '<stop offset="0.74" stop-color="' + blend(t.accent, "#ffd9b0", 0.55) + '"/></linearGradient></defs>',
          fullArt(c, "url(#arcc-sky)"),
          circle(right(1700), horizon - 100 * k, 190 * k, 'fill="#fff1dc" fill-opacity="0.35"'),
          circle(right(1700), horizon - 100 * k, 128 * k, 'fill="#fff4e2" fill-opacity="0.9"')
        ];
        for (let i = 0; i < 60; i++) art.push(circle(rng() * w, rng() * h * 0.38, (0.8 + rng() * 2.2) * k, 'fill="#ffffff" fill-opacity="' + n(0.2 + rng() * 0.6) + '"'));
        // Three ridgelines, each nearer one darker.
        [[760, 200, 0.5], [830, 150, 0.32], [895, 90, 0.16]].forEach(([base, rise, amount]) => {
          let ys = Array.from({ length: 7 }, (_, i) => low(base) - (i % 2 ? rise * (0.4 + rng() * 0.6) : rng() * rise * 0.2) * k);
          for (let level = 0, spread = rise * 0.28 * k; level < 4; level++, spread *= 0.5) {
            const next = [ys[0]];
            for (let i = 1; i < ys.length; i++) next.push((ys[i - 1] + ys[i]) / 2 + (rng() - 0.5) * spread, ys[i]);
            ys = next;
          }
          const d = ys.map((y, i) => (i ? "L" : "M") + n(i / (ys.length - 1) * w) + " " + n(Math.min(y, horizon))).join(" ");
          art.push('<path d="' + d + " L" + n(w) + " " + n(horizon) + " L0 " + n(horizon) + ' Z" fill="' + blend(t.background, t.accent, amount) + '"/>');
        });
        art.push(rect(0, horizon, w, h - horizon, 'fill="' + blend(t.background, t.accent, 0.1) + '"'));
        for (let i = 0; i < 110; i++) {
          const y = horizon + Math.pow(rng(), 1.4) * (h - horizon), near = Math.abs(rng() - 0.5);
          const x = i < 45 ? right(1700) - 150 * k + near * 600 * k - 150 * k : rng() * w;
          art.push('<rect x="' + n(x) + '" y="' + n(y) + '" width="' + n((30 + rng() * 160) * k) + '" height="' + n(3 * k) +
            '" fill="' + (i < 45 ? "#fff1dc" : blend(t.accent, "#ffffff", 0.35)) + '" fill-opacity="' + n(0.18 + rng() * 0.4) + '"/>');
        }
        // A far flock, then the lead bird at the head of the trail.
        [[1200, 668, 0.24], [1900, 90, 0.22], [1950, 400, 0.36], [1240, 520, 0.16], [1780, 560, 0.18]].forEach(([x, y, scale]) => {
          art.push(Art.swallow(right(x + (rng() - 0.5) * 60), (y + (rng() - 0.5) * 50) * k, scale * k, t.foreground));
        });
        art.push(Art.swallow(right(1262), 50 * k, 2.6 * k, t.foreground));
        const block = panelled(c, { x: 100 * k, y: 100 * k, w: 1060 * k, h: 550 * k }, { name: 140, role: 226, organization: 296, tagline: 364, details: 436 });
        return {
          art: { x: 0, y: 0, w, h },
          under: art,
          decor: block.panels,
          text: block.text,
          carriers: [{ type: "curve", points: [[140 * k, low(1100)], [640 * k, low(1105)], [right(1000), 770 * k], [right(1412), 466 * k]], endDot: 0 }, topLine(c, 110, 54)]
        };
      }
    },
    {
      id: "signal", name: "Signal", description: "Full-art night survey map; the bootstrap is the route driven across it.",
      fonts: { display: "condensed", text: "sans" }, art: { motif: "none", seed: 31, intensity: 0.5 },
      palettes: [
        palette("Phosphor", "#06100d", "#eafff3", "#a6d9bf", "#35f29a", "#06100d", "#b9ffd9"),
        palette("Night drive", "#0c0a1d", "#f6f3ff", "#c1b9e6", "#ff4fa3", "#0c0a1d", "#ffd1e6"),
        palette("Sodium", "#140f06", "#fff6e3", "#e0cba0", "#ffb020", "#140f06", "#ffe2a8")
      ],
      layout(c) {
        const { k, w, h, t, config } = c, rng = Art.random(config.art.seed);
        const art = [fullArt(c, blend(t.background, t.accent, 0.04))];
        const road = (x1, y1, x2, y2, width, alpha) => art.push('<line x1="' + n(x1) + '" y1="' + n(y1) + '" x2="' + n(x2) + '" y2="' + n(y2) +
          '" stroke="' + t.accent + '" stroke-width="' + n(width * k) + '" stroke-opacity="' + n(alpha) + '"/>');
        // Water along the right edge.
        let shore = "M " + n(w) + " 0 L " + n(w * 0.86) + " 0";
        for (let i = 1; i <= 12; i++) shore += " L " + n(w * (0.8 + rng() * 0.13)) + " " + n(h * i / 12);
        art.push('<path d="' + shore + " L " + n(w) + " " + n(h) + ' Z" fill="' + blend(t.background, "#2f6fd6", 0.2) + '"/>');
        // Two street grids meeting at an angle, with a few arterials.
        for (let i = -14; i <= 30; i++) {
          const x = i * 78 * k + rng() * 26 * k;
          road(x, 0, x + h * 0.22, h, i % 7 === 0 ? 5 : 1.5, i % 7 === 0 ? 0.3 : 0.14);
        }
        for (let i = 0; i <= 17; i++) {
          const y = i * 74 * k + rng() * 24 * k;
          road(0, y, w * 0.82, y - w * 0.045, i % 5 === 0 ? 5 : 1.5, i % 5 === 0 ? 0.3 : 0.14);
        }
        road(0, h * 0.93, w * 0.84, h * 0.08, 9, 0.2);
        // Access points with signal rings.
        for (let i = 0; i < 120; i++) {
          const x = rng() * w * 0.82, y = rng() * h, strong = rng();
          art.push(circle(x, y, (3 + strong * 5) * k, 'fill="' + t.accent + '" fill-opacity="' + n(0.35 + strong * 0.6) + '"'));
          if (strong > 0.86) {
            for (let ring = 1; ring <= 4; ring++) {
              art.push(circle(x, y, ring * 34 * k * (0.7 + strong * 0.6), 'fill="none" stroke="' + t.accent + '" stroke-width="' + n(2.2 * k) + '" stroke-opacity="' + n(0.46 - ring * 0.095) + '"'));
            }
          }
        }
        // Survey frame ticks.
        for (let x = 100 * k; x < w; x += 100 * k) road(x, 0, x, 20 * k, 2.5, 0.7);
        for (let y = 100 * k; y < h; y += 100 * k) road(0, y, 20 * k, y, 2.5, 0.7);
        const block = panelled(c, { x: 100 * k, y: h - 652 * k, w: 1060 * k, h: 556 * k }, { name: 140, role: 226, organization: 296, tagline: 364, details: 436 });
        const px = value => value / 2100 * w;
        return {
          art: { x: 0, y: 0, w, h },
          under: art,
          decor: block.panels,
          text: block.text,
          carriers: [{ type: "curve", points: [[px(110), 410 * k], [px(640), 90 * k], [px(1330), 540 * k], [px(1985), 160 * k]], endDot: 15 * k }, bottomLine(c, 110, 46)]
        };
      }
    }
  ];

  return { TEMPLATES, context, escapeXml };
});
