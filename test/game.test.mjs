import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { FILES, PRESETS, applyCustom, cleanCustom, customBroken, healthProblems, render } from "../lib/chaos.mjs";

const clean = () => Object.fromEntries(FILES.map((n) => [n, readFileSync(new URL(`../pristine/${n}`, import.meta.url), "utf8")]));

test("the untouched site is healthy and nothing reads as broken", () => {
  assert.deepEqual(healthProblems(clean()), []);
  for (const [id, p] of Object.entries(PRESETS)) assert.equal(p.broken(clean()), false, id);
});

test("every preset does damage it can detect, alone and stacked", () => {
  for (const [id, p] of Object.entries(PRESETS)) {
    const f = clean();
    p.apply(f);
    assert.equal(p.broken(f), true, id);
  }
  const f = clean();
  for (const p of Object.values(PRESETS)) p.apply(f);
  for (const [id, p] of Object.entries(PRESETS)) assert.equal(p.broken(f), true, id);
});

test("custom chaos is stripped of scripts, handlers and network access", () => {
  const { css, html } = cleanCustom({
    css: "@import 'http://x/a.css'; .z{background:url(http://x/y);color:red}",
    html: '<div class="z" onclick="x()">hi</div><script>x()</script><img src=x onerror=x()><iframe src=x></iframe><div onmouseover=x()',
  });
  assert.doesNotMatch(css + html, /script|onclick|onerror|onmouseover|iframe|<img|http|@import/i);
  assert.match(html, /<div class="z">hi<\/div>/);
});

test("custom chaos is broken until every rule and tag is gone", () => {
  const damage = cleanCustom({ css: ".disco{position:fixed;z-index:8}\n@keyframes spin{to{transform:rotate(1turn)}}", html: '<div class="disco">party</div>' });
  const f = clean();
  applyCustom(f, damage);
  assert.equal(customBroken(f, damage), true);
  f["index.html"] = clean()["index.html"];
  assert.equal(customBroken(f, damage), true);
  f["style.css"] = clean()["style.css"];
  assert.equal(customBroken(f, damage), false);
});

test("only the nonced script is inlined", () => {
  const out = render(clean(), "abc");
  assert.equal(out.match(/<script/g).length, 1);
  assert.match(out, /<script nonce="abc">/);
  assert.doesNotMatch(out, /href="style.css"/);
});
