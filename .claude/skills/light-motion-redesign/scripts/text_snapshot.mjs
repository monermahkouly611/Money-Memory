#!/usr/bin/env node
// Snapshot of every piece of visible text in a page, sorted, one per line.
// Used to prove that a redesign kept the copy word for word.
//
//   node text_snapshot.mjs <url-or-html-file> [more...] > before.txt
//   ... redesign ...
//   node text_snapshot.mjs <same inputs> > after.txt
//   diff before.txt after.txt            # empty output = copy unchanged
//
// Also captures aria-label, alt, title and placeholder, since those are copy too.
// Sorting makes the check order-independent: moving a block is fine, changing words is not.
// No dependencies; Node 18+ (uses global fetch for URLs).
import fs from "node:fs";

const decode = (s) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/g, "&");

function extract(html) {
  const body = html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<template[\s\S]*?<\/template>/gi, "")
    .replace(/<svg[\s\S]*?<\/svg>/gi, "")
    .replace(/<\?php[\s\S]*?\?>/g, " ")
    .replace(/\{\{[\s\S]*?\}\}|\{%[\s\S]*?%\}/g, " ");
  const attrs = [...body.matchAll(/\s(aria-label|alt|title|placeholder)="([^"]*)"/gi)]
    .map((m) => `${m[1].toLowerCase()}: ${decode(m[2]).replace(/\s+/g, " ").trim()}`)
    .filter((s) => !s.endsWith(": "));
  const text = body
    .split(/<[^>]+>/)
    .map((s) => decode(s).replace(/\s+/g, " ").trim())
    .filter(Boolean);
  return [...text, ...attrs];
}

const inputs = process.argv.slice(2);
if (!inputs.length) {
  console.error("usage: node text_snapshot.mjs <url-or-html-file> [...]");
  process.exit(2);
}
const out = [];
for (const input of inputs) {
  const html = /^https?:\/\//.test(input) ? await (await fetch(input)).text() : fs.readFileSync(input, "utf8");
  out.push(...extract(html).map((line) => `${line}`));
}
console.log(out.sort().join("\n"));
