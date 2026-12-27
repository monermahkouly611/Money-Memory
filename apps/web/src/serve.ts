/** Shows the built site on this computer only, with the headers the real host has to send. */
import { readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { HEADERS } from "./security.js";

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
};

const root = fileURLToPath(new URL("../dist", import.meta.url));

function fileFor(url: string): string | null {
  let path: string;
  try {
    path = decodeURIComponent(new URL(url, "http://localhost").pathname);
  } catch {
    return null;
  }
  const target = resolve(join(root, path.endsWith("/") ? `${path}index.html` : path));
  if (!target.startsWith(root + sep)) return null;
  try {
    return statSync(target).isFile() ? target : null;
  } catch {
    return null;
  }
}

const port = Number(process.env.PORT ?? 4173);
createServer((req, res) => {
  const found = fileFor(req.url ?? "/");
  const file = found ?? join(root, "404.html");
  let body: Buffer;
  try {
    body = readFileSync(file);
  } catch {
    res.writeHead(404, HEADERS).end("Not found. Build the site first: pnpm --filter web build");
    return;
  }
  res.writeHead(found ? 200 : 404, { ...HEADERS, "Content-Type": TYPES[extname(file)] ?? "application/octet-stream" }).end(body);
}).listen(port, "127.0.0.1", () => console.log(`http://127.0.0.1:${port}/`));
