#!/usr/bin/env node
// Checks the org table of a company org file against the default tree rules.
// Usage: node check-org.mjs <org-file.md>
// Exit 0: ok. Exit 1: problems (one per line). Exit 2: not checked. Reads one file and writes nothing.
import { readFileSync } from 'node:fs';

const HEADER = ['key', 'role', 'parent', 'model', 'session'];

// Splits a markdown table line into cells; "\|" stays inside a cell.
function cells(line) {
  const parts = line.trim().split(/(?<!\\)\|/);
  parts.shift();
  if (parts.length && parts[parts.length - 1].trim() === '') parts.pop();
  return parts.map((c) => c.trim().replace(/^`+|`+$/g, '').trim());
}

const isHeader = (line) => {
  if (!line.trim().startsWith('|')) return false;
  const c = cells(line);
  return c.length === HEADER.length && c.every((v, i) => v === HEADER[i]);
};

const isSeparator = (line) =>
  line !== undefined && line.trim().startsWith('|') && cells(line).every((c) => /^:?-+:?$/.test(c));

// Blanks out fenced code blocks and HTML comments, so examples are not read as the company.
// openFence is the line number of a code block that is never closed (nothing after it is read).
function visibleLines(text) {
  const noComments = text.replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, ''));
  let fence = null;
  let openFence = 0;
  const lines = noComments.split(/\r?\n/).map((line, i) => {
    const mark = /^\s*(```|~~~)/.exec(line);
    if (mark) {
      if (!fence) {
        fence = mark[1];
        openFence = i + 1;
      } else if (fence === mark[1]) fence = null;
      return '';
    }
    return fence ? '' : line;
  });
  return { lines, openFence: fence ? openFence : 0 };
}

function findTables(lines) {
  const tables = [];
  for (let i = 0; i < lines.length; i++) {
    if (!isHeader(lines[i]) || !isSeparator(lines[i + 1])) continue;
    const rows = [];
    let j = i + 2;
    for (; j < lines.length && lines[j].trim().startsWith('|'); j++) {
      rows.push({ line: j + 1, cells: cells(lines[j]) });
    }
    tables.push({ rows, start: i, end: j });
    i = j - 1;
  }
  return tables;
}

const pipes = (line) => (line.match(/(?<!\\)\|/g) ?? []).length;

// Anything after the org table that looks like a row but was not read: after a blank line or a heading,
// or without the leading pipe. A separate table with its own, different header is left alone.
function findUnreadRows(lines, tables, problems) {
  let attached = true; // still directly under the org table, with no blank line in between
  for (let i = tables[0].end; i < lines.length; i++) {
    const other = tables.find((t) => t.start === i);
    if (other) {
      i = other.end - 1;
      attached = false;
      continue;
    }
    const line = lines[i].trim();
    if (!line) {
      attached = false;
      continue;
    }
    if (line.startsWith('|') && isSeparator(lines[i + 1]) && cells(line).join().toLowerCase() !== HEADER.join()) {
      while (i + 1 < lines.length && lines[i + 1].trim().startsWith('|')) i++;
      attached = false;
      continue;
    }
    if (line.startsWith('|') || pipes(line) >= 3 || (attached && pipes(line) >= 1)) {
      problems.push(`line ${i + 1}: looks like a table row but was not read (blank line in the table, or no leading "|"): ${line}`);
    } else attached = false;
  }
}

// Bullets "- key - role" under a heading that contains "vacant" (or the Hebrew word for it), including its sub-headings.
function findVacant(lines, problems) {
  const keys = new Set();
  let level = 0;
  let found = false;
  lines.forEach((line, i) => {
    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      const depth = heading[1].length;
      if (/vacant|\u05E4\u05E0\u05D5\u05D9/i.test(heading[2])) {
        found = true;
        if (!level || depth < level) level = depth;
      } else if (level && depth <= level) level = 0;
      return;
    }
    const bullet = level && /^\s*[-*+]\s+(.*)$/.exec(line);
    if (!bullet) return;
    const m = /^(.+?)\s+[-–—]\s+\S/.exec(bullet[1].trim());
    if (m) keys.add(m[1].replace(/^`+|`+$/g, '').trim());
    else problems.push(`line ${i + 1}: vacant role is not written as "key - role": ${bullet[1].trim()}`);
  });
  return { keys, found };
}

// The family of a model cell: exactly "Opus", "Sonnet" or "Haiku", or one full id claude-<family>-*.
function modelFamily(cell) {
  const m = /^(?:(opus|sonnet|haiku)|claude-(opus|sonnet|haiku)-[a-z0-9.-]+)$/i.exec(cell ?? '');
  return m ? (m[1] ?? m[2]).toLowerCase() : null;
}

function check(rows, vacant, problems, notes) {
  const roles = [];
  for (const row of rows) {
    if (row.cells.length !== HEADER.length) {
      problems.push(`line ${row.line}: row has ${row.cells.length} cells, expected ${HEADER.length}`);
      continue;
    }
    const [key, , parent, model, session] = row.cells;
    if (!key || key === '-') problems.push(`line ${row.line}: empty key`);
    else if (!parent) problems.push(`line ${row.line}: role ${key} has an empty parent (use "-" for the root)`);
    roles.push({ key, parent, model, session, line: row.line });
  }
  if (roles.length < 2) {
    problems.push(`fewer than 2 roles (${roles.length} read): a company needs a CEO and at least one more role`);
  }

  const byKey = new Map();
  for (const role of roles) {
    if (byKey.has(role.key)) problems.push(`duplicate key: ${role.key} (lines ${byKey.get(role.key).line} and ${role.line})`);
    else byKey.set(role.key, role);
  }

  const roots = roles.filter((r) => r.parent === '-');
  if (roots.length === 0) problems.push('no root: exactly one role must have parent "-"');
  if (roots.length > 1) problems.push(`more than one root: ${roots.map((r) => r.key).join(', ')}`);

  const reports = new Map();
  for (const role of roles) {
    if (!role.parent || role.parent === '-') continue;
    if (!byKey.has(role.parent)) problems.push(`missing parent: ${role.key} reports to ${role.parent}, which is not in the table`);
    if (!reports.has(role.parent)) reports.set(role.parent, []);
    reports.get(role.parent).push(role);
  }

  const done = new Set();
  for (const start of byKey.keys()) {
    const path = [];
    let key = start;
    while (byKey.has(key) && !done.has(key) && !path.includes(key)) {
      path.push(key);
      key = byKey.get(key).parent;
    }
    if (path.includes(key)) {
      const loop = path.slice(path.indexOf(key));
      problems.push(`cycle: ${[...loop, key].join(' -> ')}`);
    }
    for (const k of path) done.add(k);
  }

  const bySession = new Map();
  for (const role of roles) {
    if (!role.session || role.session === '-') continue;
    if (bySession.has(role.session)) {
      problems.push(`duplicate session: ${bySession.get(role.session)} and ${role.key} both have session "${role.session}"`);
    } else bySession.set(role.session, role.key);
  }

  // Kinds, by reports and model. A role with reports is a manager and must be Opus.
  // A leaf on Sonnet or Haiku is a worker; its parent must not be the root (the tree is CEO -> managers -> workers).
  // A leaf on Opus is read as a manager that has no worker yet (normal, also after its last worker was fired): a note, not a problem.
  const kindOf = new Map();
  for (const role of roles) {
    const family = modelFamily(role.model);
    if (reports.has(role.key)) {
      kindOf.set(role.key, 'manager');
      if (family !== 'opus') {
        problems.push(`wrong model: ${role.key} has reports (manager), expected opus (that word alone, or one id claude-opus-...), found "${role.model}"`);
      }
    } else if (family === 'sonnet' || family === 'haiku') {
      kindOf.set(role.key, 'worker');
      if (role.parent === '-') continue;
      const parent = byKey.get(role.parent);
      if (parent && parent.parent === '-') {
        problems.push(`worker directly under the CEO (old default): ${role.key} reports to ${role.parent}; workers belong under a manager`);
      }
    } else if (family === 'opus') {
      kindOf.set(role.key, 'manager');
      if (role.parent !== '-') {
        notes.push(`note: ${role.key} is on Opus and has no reports, so it is read as a manager without workers (normal). If it is really a worker, its model is wrong (expected sonnet or haiku).`);
      }
    } else {
      problems.push(`wrong model: ${role.key} has no reports, expected sonnet or haiku (worker) or opus (manager without workers yet), found "${role.model}"`);
    }
  }

  for (const [manager, list] of reports) {
    const managers = list.filter((r) => kindOf.get(r.key) === 'manager').map((r) => r.key);
    const workers = list.filter((r) => kindOf.get(r.key) === 'worker').map((r) => r.key);
    if (managers.length && workers.length) {
      problems.push(`mixed level under ${manager}: managers: ${managers.join(', ')}; workers: ${workers.join(', ')}`);
    }
  }

  for (const role of roles) {
    if (!vacant.has(role.key)) continue;
    if (role.session && role.session !== '-') {
      problems.push(`vacant role has a session: ${role.key} is listed as vacant but has session "${role.session}"`);
    } else {
      problems.push(`role is both in the table and vacant: ${role.key} (a table row without a session is waiting to open, so remove it from one of the two)`);
    }
  }
  return roles.length;
}

function main(file) {
  if (!file) {
    console.log('usage: node check-org.mjs <org-file.md> (not checked)');
    return 2;
  }
  let text;
  try {
    text = readFileSync(file, 'utf8');
  } catch (error) {
    console.log(`cannot read the file, not checked: ${error.code ?? error.message}`);
    return 2;
  }
  const { lines, openFence } = visibleLines(text.replace(/^﻿/, ''));
  const tables = findTables(lines);
  if (!tables.length) {
    console.log('unknown table format, not checked');
    return 2;
  }
  const problems = [];
  const notes = [];
  if (tables.length > 1) problems.push(`found ${tables.length} org tables, expected one (only the first was checked)`);
  if (openFence) problems.push(`line ${openFence}: a code block is never closed, so the lines after it were not read`);
  findUnreadRows(lines, tables, problems);
  const vacant = findVacant(lines, problems);
  const count = check(tables[0].rows, vacant.keys, problems, notes);
  if (!vacant.found) {
    console.log('note: no vacant-roles heading ("Vacant") found, so the vacant list was not checked');
  }
  for (const note of notes) console.log(note);
  if (problems.length) {
    for (const problem of problems) console.log(problem);
    console.log(`${problems.length} problem(s) found.`);
    return 1;
  }
  console.log(`OK: ${count} role(s) in the table follow the default tree rules. The app itself was not checked.`);
  return 0;
}

process.exitCode = main(process.argv[2]);
