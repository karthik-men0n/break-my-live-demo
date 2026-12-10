// Sabotage: every preset really edits the live files, and knows how to tell
// whether its damage is still there.
import vm from "node:vm";

export const FILES = ["index.html", "style.css", "app.js"];

const PALETTE = {
  "--night": "#14233a", "--dusk": "#3b4a6b", "--snow": "#eef3f4", "--ember": "#ffb454",
  "--flame": "#f2643d", "--timber": "#6b4230", "--pine": "#1d3b3a",
};
const REQUIRED_RULES = [".sky", ".moon", ".hills", ".scene", "h1", ".cabin", ".roof", ".walls", ".window", ".door", ".fire", ".flame", ".menu", "#snow"];
const REQUIRED_HTML = ['class="sky"', 'id="scene"', 'id="cabin"', 'id="fire"', 'id="menu"', 'id="snow"', 'href="style.css"', 'src="app.js"', "Come in, stamp your boots, the kettle is on."];

const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const squash = (s) => stripComments(s).replace(/\s+/g, "");
const cssVar = (css, name) => [...css.matchAll(new RegExp(`${name}\\s*:\\s*([^;}]+)`, "g"))].at(-1)?.[1].trim().toLowerCase();
const constant = (js, name) => js.match(new RegExp(`\\b${name}\\s*=\\s*([^;\\n]+)`))?.[1].trim();
const setConstant = (js, name, value) => js.replace(new RegExp(`(\\b${name}\\s*=\\s*)[^;\\n]+`), `$1${value}`);
const braces = (css) => {
  let depth = 0;
  for (const c of stripComments(css)) {
    if (c === "{") depth++;
    if (c === "}" && --depth < 0) return false;
  }
  return depth === 0;
};
const textOf = (html, tag) => html.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`))?.[1].trim();

export const PRESETS = {
  css: {
    label: "Corrupt CSS",
    apply(f) {
      const lurid = ["#ff00d4", "#39ff14", "#ffff00", "#00e5ff", "#7a00ff", "#ff3b00", "#b4ff00"];
      Object.keys(PALETTE).forEach((name, i) => {
        f["style.css"] = f["style.css"].replace(new RegExp(`(${name}\\s*:\\s*)[^;}]+`), `$1${lurid[i]}`);
      });
      f["style.css"] = f["style.css"]
        .replace(/(--font\s*:\s*)[^;}]+/, '$1"Comic Sans MS", Papyrus, fantasy')
        .replace(/(\.roof\s*\{[^}]*)\}/, "$1"); // one lost brace swallows every rule after it
    },
    broken: (f) =>
      !braces(f["style.css"]) ||
      !/^georgia/.test(cssVar(f["style.css"], "--font") ?? "") ||
      Object.entries(PALETTE).some(([k, v]) => cssVar(f["style.css"], k) !== v),
    symptom: "Colours and font no longer match the house rules, and style.css has unbalanced braces.",
  },
  empanadas: {
    label: "Spawn 100 Empanadas",
    apply(f) {
      f["app.js"] += `
// TODO: ask catering who approved this
function spawnEmpanadas(count) {
  for (let i = 0; i < count; i++) {
    const e = document.createElement("div");
    e.innerHTML = '<svg viewBox="0 0 60 36"><path d="M3 30 Q5 3 30 3 T57 30 Q30 37 3 30Z" fill="#d9923b"/><path d="M4 30 q4 -5 8 1 q4 -5 8 1 q4 -5 8 1 q4 -5 8 0 q4 -5 8 0 q4 -5 8 -1" fill="none" stroke="#8a4d16" stroke-width="3"/></svg>';
    e.className = "empanada";
    const size = 5 + Math.random() * 7;
    e.style.cssText = "position:fixed;z-index:9;width:" + size + "vw;left:" + Math.random() * 94 + "vw;top:" + Math.random() * 90 + "vh";
    document.body.append(e);
    e.animate(
      [{ transform: "translateY(-110vh) rotate(0)" }, { transform: "translateY(0) rotate(720deg)" }, { transform: "translateY(-6vh) rotate(700deg)" }, { transform: "none" }],
      { duration: 900 + Math.random() * 1400, easing: "ease-in", fill: "backwards", delay: Math.random() * 1200 },
    );
  }
}
spawnEmpanadas(100);
`;
    },
    broken: (f) => FILES.some((n) => /empanada/i.test(f[n])),
    symptom: "One hundred empanadas are falling on the cabin. They are not on the menu.",
  },
  gravity: {
    label: "Invert Gravity",
    apply(f) {
      f["app.js"] = setConstant(f["app.js"], "GRAVITY", "-6");
      f["style.css"] += "\n.scene {\n  transform: rotate(180deg);\n  transition: transform 1s;\n}\n\n.hills {\n  transform: scaleY(-1);\n  top: 0;\n}\n";
    },
    broken: (f) => constant(f["app.js"], "GRAVITY") !== "1" || /rotate\(180deg\)|scaleY\(-1\)/i.test(f["style.css"]),
    symptom: "Snow is falling up and the whole cabin is upside down. More than one file is involved.",
  },
  fire: {
    label: "Put Out The Fire",
    apply(f) {
      f["app.js"] = setConstant(f["app.js"], "FIRE_LIT", "false");
      f["style.css"] += "\n.window {\n  background: #0a0d12;\n  box-shadow: none;\n}\n";
    },
    broken: (f) => constant(f["app.js"], "FIRE_LIT") !== "true" || /background:#0a0d12/i.test(squash(f["style.css"])),
    symptom: "The fire is out and the cabin windows have gone dark.",
  },
  heatwave: {
    label: "Start A Heatwave",
    apply(f) {
      f["app.js"] = setConstant(f["app.js"], "SNOWFLAKES", "0");
      f["style.css"] += "\n.sky {\n  background: linear-gradient(#37c3ff, #ffe27a);\n}\n\n.moon {\n  background: #ffd500;\n  width: 30vmin;\n  height: 30vmin;\n}\n\n.hill-near {\n  fill: #e8c877;\n}\n";
    },
    broken: (f) => {
      const n = Number(constant(f["app.js"], "SNOWFLAKES"));
      return !(n >= 60 && n <= 200) || /#37c3ff|#ffd500|#e8c877/i.test(f["style.css"]);
    },
    symptom: "It is midday in July. The snow has gone and the moon is a sun.",
  },
  rename: {
    label: "Sell To Corporate",
    apply(f) {
      f["index.html"] = f["index.html"]
        .replace(/<h1>[\s\S]*?<\/h1>/, "<h1>CabinCorp Synergy Portal</h1>")
        .replace(/<title>[\s\S]*?<\/title>/, "<title>CabinCorp Synergy Portal</title>")
        .replace(/<li>Hot chocolate[^<]*<\/li>/, "<li>Beverage-as-a-Service (contact sales)</li>")
        .replace(/<li>Miso ramen[^<]*<\/li>/, "<li>Q4 noodle deliverables</li>");
    },
    broken: (f) =>
      textOf(f["index.html"], "h1") !== "The Last Warm Cabin" ||
      textOf(f["index.html"], "title") !== "The Last Warm Cabin" ||
      !/hot chocolate/i.test(f["index.html"]) || !/miso ramen/i.test(f["index.html"]) ||
      /synergy|as-a-service|deliverables/i.test(f["index.html"]),
    symptom: "The cabin has been acquired. The heading, page title and menu are now corporate.",
  },
};

// --- Custom chaos -----------------------------------------------------------

const ALLOWED_TAGS = new Set("div span p b i em strong h2 h3 ul ol li br hr marquee blink svg g path circle ellipse rect line polygon polyline text small big".split(" "));

export function cleanCustom({ css = "", html = "" }) {
  css = css.replace(/@import[^;]*;?/gi, "").replace(/url\s*\([^)]*\)/gi, "none").replace(/expression\s*\(/gi, "(").replace(/<\/?style[^>]*>/gi, "").slice(0, 5000);
  if (!braces(css)) css = "";
  html = html
    .slice(0, 3500)
    .replace(/<(script|style|iframe|object|embed)\b[\s\S]*?(<\/\1\s*>|$)/gi, "")
    .replace(/<\/?([a-z][\w-]*)\b[^>]*(>|$)/gi, (tag, name, end) => (end && ALLOWED_TAGS.has(name.toLowerCase()) ? tag : ""))
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/\s(?:xlink:)?href\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "");
  return { css: css.trim(), html: html.trim() };
}

export function applyCustom(f, { css, html }) {
  if (css) f["style.css"] += `\n${css}\n`;
  if (html) f["index.html"] = f["index.html"].includes('<canvas id="snow">')
    ? f["index.html"].replace('<canvas id="snow">', () => `${html}\n  <canvas id="snow">`)
    : f["index.html"].replace(/<\/body>/i, () => `${html}\n</body>`);
}

// Fixed only when none of the injected rules or tags survive. Rules inside an
// at-rule are covered because the innermost blocks are what gets matched.
export function customBroken(f, { css, html }) {
  const live = squash(f["style.css"]);
  const rules = squash(css).match(/[^{}]+\{[^{}]+\}/g) ?? [];
  const page = f["index.html"].replace(/\s+/g, "");
  const tags = (html.match(/<[a-z][^>]*>[^<]*/gi) ?? []).map((t) => t.replace(/\s+/g, "")).filter((t) => t.length > 12);
  return rules.some((r) => live.includes(r)) || tags.some((t) => page.includes(t));
}

// --- Health -----------------------------------------------------------------

export function healthProblems(f) {
  const out = [];
  if (!braces(f["style.css"])) out.push("style.css: unbalanced braces");
  const css = stripComments(f["style.css"]);
  for (const sel of REQUIRED_RULES) {
    if (!new RegExp(`(^|[},\\s])${sel.replace(/[.#]/g, "\\$&")}\\s*[,{]`).test(css)) out.push(`style.css: the ${sel} rule is missing`);
  }
  for (const bit of REQUIRED_HTML) if (!f["index.html"].includes(bit)) out.push(`index.html: missing ${bit}`);
  try {
    new vm.Script(f["app.js"]); // parses only, never runs
  } catch (e) {
    out.push(`app.js: ${e.message}`);
  }
  for (const fn of ["snow", "flicker", "resize"]) if (!new RegExp(`function ${fn}\\b`).test(f["app.js"])) out.push(`app.js: function ${fn} is missing`);
  return out;
}

// What the browser gets: one document, so the sandboxed page needs no network.
export function render(f, nonce) {
  return f["index.html"]
    .replace(/<link[^>]*href="style\.css"[^>]*>/i, () => `<style>${f["style.css"].replace(/<\/style/gi, "<\\/style")}</style>`)
    .replace(/<script[^>]*src="app\.js"[^>]*><\/script>/i, () => `<script nonce="${nonce}">${f["app.js"].replace(/<\/script/gi, "<\\/script")}</script>`);
}
