// SPDX-License-Identifier: MIT
// Where a rendered tool leaves its pictures and reports: .ff/<kind>/<name> in the project when there is a .ff folder,
// else the system's temporary folder. A library: it has no command of its own.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export function outDir(kind, name, dir = process.cwd()) {
  const ff = path.join(dir, '.ff'), base = fs.existsSync(ff) ? path.join(ff, kind, name) : path.join(os.tmpdir(), `ff-${kind}`, name);
  fs.mkdirSync(path.dirname(base), { recursive: true });
  // Names go by the second: two runs started together must not write over each other.
  for (let n = 1; ; n++) {
    const folder = n === 1 ? base : `${base}-${n}`;
    try { fs.mkdirSync(folder); return folder; } catch (e) { if (e.code !== 'EEXIST') throw e; }
  }
}
