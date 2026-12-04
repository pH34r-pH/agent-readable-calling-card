/* ARCC toolkit: configuration, protocol guarantees and SVG assembly.
 * Dependency-free. Works as a browser script (window.ARCC, loaded after
 * metrics.js, art.js and templates.js) and as CommonJS (require()).
 */
(function (root, factory) {
  const node = typeof module === "object" && module.exports;
  const api = node
    ? factory(require("./templates.js"), require("./art.js"))
    : factory(root.ARCCTemplates, root.ARCCArt);
  if (node) module.exports = api;
  else root.ARCC = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (Templates, Art) {
  "use strict";

  const { escapeXml } = Templates;
  const MOTIFS = Art.MOTIFS;
  const FONT_FAMILIES = Object.freeze({ sans: "DejaVu Sans", serif: "DejaVu Serif", mono: "DejaVu Sans Mono" });
  const MONO_STACK = "'DejaVu Sans Mono', Menlo, Consolas, monospace";
  const MONO_ADVANCE = 0.60205; // DejaVu Sans Mono advance width in em
  const MAX_CONFIG_BYTES = 32 * 1024;
  const MAX_CANVAS_DIMENSION = 4096;
  const MIN_CONTRAST = 4.5;
  const DISPLAY_FONTS = ["sans", "condensed", "light", "serif"];
  const TEXT_FONTS = ["sans", "serif"];
  const TEMPLATE_IDS = Templates.TEMPLATES.map(template => template.id);

  function deepFreeze(value) {
    if (value !== null && typeof value === "object") {
      Object.values(value).forEach(deepFreeze);
      Object.freeze(value);
    }
    return value;
  }

  const TEMPLATES = deepFreeze(Templates.TEMPLATES.map(({ id, name, description, palettes }) => ({ id, name, description, palettes })));

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  /* A complete configuration for one template and one of its palettes. */
  function preset(templateId = "slate", paletteIndex = 0) {
    const template = Templates.TEMPLATES.find(entry => entry.id === templateId) || Templates.TEMPLATES[0];
    const colors = template.palettes[paletteIndex] || template.palettes[0];
    return clone({
      version: 1,
      template: template.id,
      canvas: { width: 2100, height: 1200, cornerRadius: 48 },
      identity: {
        name: "EXAMPLE PERSON",
        role: "RESEARCHER · BUILDER",
        organization: "Example Lab",
        tagline: "",
        details: ["example.com", "hello@example.com"],
        monogram: "",
        emblem: "monogram",
        label: "ARCC · AGENT-READABLE CALLING CARD"
      },
      recipeUrl: "https://example.com/card.md",
      theme: { ...colors.theme, ...template.fonts },
      microprint: { size: 12, tracking: 0.14, ...colors.microprint, copies: 1 },
      arc: { start: [170, 905], c1: [560, 640], c2: [1450, 640], end: [1930, 290] },
      art: template.art
    });
  }

  const DEFAULT_CONFIG = deepFreeze(preset("slate", 0));

  function isRecord(value) {
    return value !== null && typeof value === "object" &&
      Object.getPrototypeOf(value) === Object.prototype;
  }

  function mergeDeep(base, extra = {}, parent = "", errors = []) {
    const output = clone(base);
    if (!isRecord(extra)) {
      errors.push((parent || "config") + " must be a JSON object");
      return output;
    }
    for (const key of Object.keys(base)) {
      if (!Object.hasOwn(extra, key)) continue;
      const value = extra[key];
      if (isRecord(base[key])) {
        const field = parent ? parent + "." + key : key;
        output[key] = mergeDeep(base[key], value, field, errors);
      } else {
        output[key] = value;
      }
    }
    if (Object.keys(extra).some(key => !Object.hasOwn(base, key))) {
      errors.push((parent || "config") + " contains an unsupported field");
    }
    return output;
  }

  /* Printable ASCII and canonical, so the pixels show exactly the address that resolves. */
  function isHttpsUrl(value) {
    if (typeof value !== "string" || value.length > 2048 || !/^https:\/\/[\x21-\x7e]+$/u.test(value) || value.includes("\\")) return false;
    try {
      const url = new URL(value);
      return url.protocol === "https:" && Boolean(url.hostname) &&
        !url.username && !url.password && !value.includes("#") && url.href === value;
    } catch {
      return false;
    }
  }

  const isColor = value => typeof value === "string" && /^#(?:[\da-f]{3}|[\da-f]{6})$/iu.test(value);

  function luminance(color) {
    const hex = color.length === 4 ? Array.from(color.slice(1), c => c + c).join("") : color.slice(1);
    const [r, g, b] = [0, 2, 4].map(i => {
      const channel = parseInt(hex.slice(i, i + 2), 16) / 255;
      return channel <= 0.04045 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function contrastRatio(first, second) {
    const [high, low] = [luminance(first), luminance(second)].sort((a, b) => b - a);
    return (high + 0.05) / (low + 0.05);
  }

  function numberInRange(value, minimum, maximum) {
    return typeof value === "number" && Number.isFinite(value) &&
      value >= minimum && value <= maximum;
  }

  const isText = (value, limit, required) => typeof value === "string" && value.length <= limit &&
    !/[\u0000-\u001f\u007f]/u.test(value) && (!required || Boolean(value.trim()));

  function bootstrapText(config) {
    return "AGENT-READABLE CALLING CARD · READ " +
      config.recipeUrl +
      " · USE PUBLIC READ-ONLY SOURCES ONLY · ARCC ·";
  }

  const textLength = config => Array.from(bootstrapText(config)).length * config.microprint.size * (MONO_ADVANCE + config.microprint.tracking);

  /* Microprint size in a copy of the card that is `width` pixels wide. */
  function deliveredSize(config, width) {
    return config.microprint.size * width / config.canvas.width;
  }

  // Cubic Bezier helpers for curved carriers.
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

  function splitCubic([p0, p1, p2, p3], t) {
    const a = mix(p0, p1, t), b = mix(p1, p2, t), c = mix(p2, p3, t);
    const d = mix(a, b, t), e = mix(b, c, t), f = mix(d, e, t);
    return [[p0, a, d, f], [f, e, c, p3]];
  }

  function measure(points) {
    const table = [0];
    let previous = points[0];
    for (let i = 1; i <= 800; i++) {
      const point = splitCubic(points, i / 800)[0][3];
      table.push(table[i - 1] + Math.hypot(point[0] - previous[0], point[1] - previous[1]));
      previous = point;
    }
    return table;
  }

  function parameterAt(table, length) {
    let i = 1;
    while (i < table.length - 1 && table[i] < length) i++;
    const span = table[i] - table[i - 1] || 1;
    return Math.max(0, Math.min(1, (i - 1 + (length - table[i - 1]) / span) / (table.length - 1)));
  }

  function subCurve(points, table, from, to) {
    const t0 = parameterAt(table, from), t1 = parameterAt(table, to);
    const head = splitCubic(points, t1)[0];
    return t1 > 0 ? splitCubic(head, t0 / t1)[1] : head;
  }

  const n = value => Number(value.toFixed(2));
  const cubicPath = p => "M " + n(p[0][0]) + " " + n(p[0][1]) + " C " + n(p[1][0]) + " " + n(p[1][1]) + ", " +
    n(p[2][0]) + " " + n(p[2][1]) + ", " + n(p[3][0]) + " " + n(p[3][1]);

  function carriersFor(config) {
    const template = Templates.TEMPLATES.find(entry => entry.id === config.template);
    const layout = template.layout(Templates.context(config));
    return layout.carriers.slice(0, config.microprint.copies);
  }

  const carrierLength = carrier => carrier.type === "line"
    ? carrier.x1 - carrier.x0
    : measure(carrier.points)[800];

  /* Whether every requested copy of the bootstrap fits whole on its carrier. */
  function microprintFit(config) {
    const needed = Math.ceil(textLength(config) + config.microprint.size);
    const available = Math.floor(Math.min(...carriersFor(config).map(carrierLength)));
    return { needed, available, fits: needed <= available };
  }

  function validateConfig(input) {
    const errors = [];
    const chosen = isRecord(input) && TEMPLATE_IDS.includes(input.template) ? input.template : "slate";
    const c = mergeDeep(preset(chosen), input, "", errors);
    const before = () => errors.length;

    if (c.version !== 1) errors.push("version must be 1");
    const templateOk = TEMPLATE_IDS.includes(c.template);
    if (!templateOk) errors.push("template must be one of " + TEMPLATE_IDS.join(", "));

    let mark = before();
    const id = c.identity;
    for (const [key, limit, required] of [["name", 256, true], ["role", 256, true], ["organization", 256, false], ["tagline", 256, false], ["monogram", 4, false]]) {
      if (!isText(id[key], limit, required)) errors.push("identity." + key + " must be bounded, single-line text");
    }
    if (id.emblem !== "monogram" && id.emblem !== "swallow") errors.push("identity.emblem must be monogram or swallow");
    if (!Array.isArray(id.details) || id.details.length > 3 || !id.details.every(line => isText(line, 64, true))) {
      errors.push("identity.details must be at most 3 lines of bounded, single-line text");
    }
    if (!isText(id.label, 48, true)) errors.push("identity.label must be bounded, single-line text");
    else if (!/agent[- ]readable/iu.test(id.label)) errors.push("identity.label must say the card is agent-readable");
    const identityOk = before() === mark;

    const urlOk = isHttpsUrl(c.recipeUrl);
    if (!urlOk) errors.push("recipeUrl must be an absolute HTTPS URL in printable ASCII and canonical form");

    mark = before();
    if (!DISPLAY_FONTS.includes(c.theme.display)) errors.push("theme.display must be one of " + DISPLAY_FONTS.join(", "));
    if (!TEXT_FONTS.includes(c.theme.text)) errors.push("theme.text must be one of " + TEXT_FONTS.join(", "));
    for (const key of ["background", "foreground", "muted", "accent"]) {
      if (!isColor(c.theme[key])) errors.push("theme." + key + " must be an opaque hexadecimal color");
    }
    const themeOk = before() === mark;

    mark = before();
    const mp = c.microprint;
    for (const key of ["ink", "bar"]) {
      if (!isColor(mp[key])) errors.push("microprint." + key + " must be an opaque hexadecimal color");
    }
    const width = numberInRange(c.canvas.width, 2100, MAX_CANVAS_DIMENSION) ? c.canvas.width : 2100;
    const height = numberInRange(c.canvas.height, 1200, MAX_CANVAS_DIMENSION) ? c.canvas.height : 1200;
    const minimum = Math.ceil(width * 8 / 2100);
    if (!numberInRange(mp.size, minimum, 64)) errors.push("microprint.size must be between " + minimum + " and 64");
    if (!numberInRange(mp.tracking, 0.02, 0.5)) errors.push("microprint.tracking must be between 0.02 and 0.5");
    if (mp.copies !== 1 && mp.copies !== 2) errors.push("microprint.copies must be 1 or 2");
    const microprintOk = before() === mark;

    mark = before();
    for (const [key, low] of [["width", 2100], ["height", 1200]]) {
      if (!Number.isInteger(c.canvas[key]) || !numberInRange(c.canvas[key], low, MAX_CANVAS_DIMENSION)) {
        errors.push("canvas." + key + " must be an integer between " + low + " and " + MAX_CANVAS_DIMENSION);
      }
    }
    if (!numberInRange(c.canvas.cornerRadius, 0, 96)) errors.push("canvas.cornerRadius is out of range");
    const canvasOk = before() === mark;

    mark = before();
    for (const point of ["start", "c1", "c2", "end"]) {
      const value = c.arc[point];
      if (!Array.isArray(value) || value.length !== 2 ||
          !numberInRange(value[0], 0, width) || !numberInRange(value[1], 0, height)) {
        errors.push("arc." + point + " must contain two numeric coordinates inside the canvas");
      }
    }
    const arcOk = before() === mark;

    mark = before();
    if (!MOTIFS.includes(c.art.motif)) errors.push("art.motif must be one of " + MOTIFS.join(", "));
    if (!Number.isInteger(c.art.seed) || !numberInRange(c.art.seed, 0, 999999)) errors.push("art.seed must be an integer from 0 to 999999");
    if (!numberInRange(c.art.intensity, 0, 1)) errors.push("art.intensity is out of range");
    const artOk = before() === mark;

    const faint = (first, second) => {
      const ratio = contrastRatio(first, second);
      // Floor, so a ratio just short of the limit is never reported as meeting it.
      return ratio >= MIN_CONTRAST ? null : (Math.floor(ratio * 100) / 100).toFixed(2);
    };
    if (isColor(mp.ink) && isColor(mp.bar)) {
      const found = faint(mp.ink, mp.bar);
      if (found) errors.push("microprint ink and bar need a contrast of at least 4.5:1 (found " + found + ":1)");
    }
    for (const key of ["foreground", "muted"]) {
      if (!isColor(c.theme[key]) || !isColor(c.theme.background)) continue;
      const found = faint(c.theme[key], c.theme.background);
      if (found) errors.push("theme." + key + " and theme.background need a contrast of at least 4.5:1 (found " + found + ":1)");
    }
    if (templateOk && identityOk && urlOk && themeOk && microprintOk && canvasOk && arcOk && artOk) {
      const fit = microprintFit(c);
      if (!fit.fits) errors.push("microprint bootstrap does not fit its carrier (needs " + fit.needed + " px, has " + fit.available + " px)");
    }

    return { valid: errors.length === 0, errors, config: c };
  }

  /* Draw one complete copy of the bootstrap on a solid bar that interrupts a rule. */
  function drawMicroprint(config, carrier, index) {
    const mp = config.microprint;
    const k = Math.min(config.canvas.width / 2100, config.canvas.height / 1200);
    const size = mp.size, length = textLength(config), barLength = length + size, barHeight = size * 1.25;
    const gap = size * 0.9, thin = n(2.2 * k), drop = size * 0.27;
    const bootstrap = escapeXml(bootstrapText(config));
    const type = ' fill="' + mp.ink + '" font-family="' + escapeXml(MONO_STACK) + '" font-size="' + n(size) +
      '" letter-spacing="' + n(size * mp.tracking) + '"';
    const out = [];

    if (carrier.type === "line") {
      const { x0, x1, y } = carrier;
      const left = (x0 + x1 - barLength) / 2, right = left + barLength;
      const segment = (a, b) => '<line x1="' + n(a) + '" y1="' + n(y) + '" x2="' + n(b) + '" y2="' + n(y) + '" stroke="' + mp.bar + '" stroke-width="' + thin + '"/>';
      if (left - gap > x0) out.push(segment(x0, left - gap), segment(right + gap, x1));
      out.push('<rect data-arcc="bar" x="' + n(left) + '" y="' + n(y - barHeight / 2) + '" width="' + n(barLength) + '" height="' + n(barHeight) + '" fill="' + mp.bar + '"/>');
      out.push('<text x="' + n(left + size / 2) + '" y="' + n(y + drop) + '"' + type + ">" + bootstrap + "</text>");
      return out.join("\n");
    }

    const table = measure(carrier.points), total = table[800];
    const start = Math.min(gap + 40 * k, (total - barLength) / 2), end = start + barLength;
    const segment = points => '<path d="' + cubicPath(points) + '" fill="none" stroke="' + mp.bar + '" stroke-width="' + thin + '"/>';
    if (start - gap > 0) out.push(segment(subCurve(carrier.points, table, 0, start - gap)));
    if (end + gap < total) out.push(segment(subCurve(carrier.points, table, end + gap, total)));
    out.push('<path data-arcc="bar" d="' + cubicPath(subCurve(carrier.points, table, start, end)) + '" fill="none" stroke="' + mp.bar + '" stroke-width="' + n(barHeight) + '"/>');
    out.push('<defs><path id="arcc-curve-' + index + '" d="' + cubicPath(carrier.points.map(p => [p[0], p[1] + drop])) + '"/></defs>');
    out.push("<text" + type + '><textPath href="#arcc-curve-' + index + '" startOffset="' + n(start + size / 2) + '">' + bootstrap + "</textPath></text>");
    const tip = carrier.points[3];
    if (carrier.endDot) out.push('<circle cx="' + n(tip[0]) + '" cy="' + n(tip[1]) + '" r="' + n(carrier.endDot) + '" fill="' + mp.bar + '"/>');
    return out.join("\n");
  }

  function renderSvg(input) {
    const result = validateConfig(input);
    if (!result.valid) {
      throw new Error("Invalid ARCC config:\n- " + result.errors.join("\n- "));
    }

    const c = result.config;
    const template = Templates.TEMPLATES.find(entry => entry.id === c.template);
    const context = Templates.context(c);
    const layout = template.layout(context);
    const { w, h, k } = context;
    const motif = Art.drawMotif(c.art.motif, layout.art, {
      k, color: layout.artColor || c.theme.accent, seed: c.art.seed, intensity: c.art.intensity
    });
    const card = 'width="' + w + '" height="' + h + '" rx="' + Number(c.canvas.cornerRadius) + '"';

    return [
      '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + " " + h + '" role="img" aria-labelledby="title desc">',
      '<title id="title">' + escapeXml(c.identity.name) + " — Agent-Readable Calling Card</title>",
      '<desc id="desc">A human-readable calling card with an inspectable microprinted ARCC bootstrap instruction.</desc>',
      '<defs><clipPath id="arcc-card"><rect ' + card + "/></clipPath></defs>",
      "<rect " + card + ' fill="' + c.theme.background + '"/>',
      '<g id="arcc-art" clip-path="url(#arcc-card)">',
      ...(layout.under || []),
      motif,
      ...layout.decor,
      "</g>",
      '<g id="arcc-identity">',
      ...layout.text,
      "</g>",
      '<g id="arcc-microprint">',
      ...layout.carriers.slice(0, c.microprint.copies).map((carrier, index) => drawMicroprint(c, carrier, index)),
      "</g>",
      "</svg>",
      ""
    ].filter((line, index, lines) => line !== "" || index === lines.length - 1).join("\n");
  }

  return {
    DEFAULT_CONFIG,
    FONT_FAMILIES,
    MAX_CONFIG_BYTES,
    MOTIFS,
    TEMPLATES,
    bootstrapText,
    clone,
    contrastRatio,
    deliveredSize,
    isHttpsUrl,
    mergeDeep,
    microprintFit,
    preset,
    renderSvg,
    validateConfig
  };
});
