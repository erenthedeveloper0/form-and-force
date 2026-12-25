// SPDX-License-Identifier: MIT
// What a script is given, checked before it is used: the options on its command line, and the JSON files that people and
// models fill in. Both are refused in one plain sentence, never with a stack trace. An option that is ignored is worse than
// one that is refused: "--scop L" looks as if it had been obeyed. A library: it has no command of its own.

// What is wrong with the options, or null. `values` take a value, `flags` do not; --help is always known.
export function optionError(argv, { values = [], flags = [] } = {}) {
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!/^--[a-z]/i.test(a) || a === '--help' || flags.includes(a.slice(2))) continue;
    if (!values.includes(a.slice(2))) return `unknown option ${a}. See --help.`;
    if (argv[i + 1] === undefined || /^--[a-z]/i.test(argv[i + 1])) return `${a} needs a value. See --help.`;
    i++;
  }
  return null;
}

// Where a file is not shaped the way it is read, or null. A path names a list of objects: 'seeds', 'subject.facts', or
// 'treatments.*.execution' for a list inside every entry of a list. What is missing is left to the checks, which say what belongs
// there, unless the path ends in '!': 'frames!' has to be there. 'reading{}' is an object, not a list, and has to be there too.
export function shapeError(doc, paths) {
  const look = (value, rest, said, must, object) => {
    if (value === undefined || value === null) return must || object ? `${said} is missing` : null;
    if (!rest.length && object) return typeof value === 'object' && !Array.isArray(value) ? null : `${said} is not an object`;
    if (!rest.length) {
      if (!Array.isArray(value)) return `${said} is not a list`;
      const i = value.findIndex((x) => !x || typeof x !== 'object' || Array.isArray(x));
      return i < 0 ? null : `${said}[${i}] is not an object`;
    }
    const [head, ...tail] = rest;
    if (head === '*') { for (const [i, x] of (Array.isArray(value) ? value : []).entries()) { const e = look(x, tail, `${said}[${i}]`, false, false); if (e) return e; } return null; }
    if (typeof value !== 'object' || Array.isArray(value)) return `${said || 'the file'} is not an object`;
    return look(value[head], tail, said ? `${said}.${head}` : head, must, object);
  };
  for (const p of paths) { const e = look(doc, p.replace(/!$|\{\}$/, '').split('.'), '', p.endsWith('!'), p.endsWith('{}')); if (e) return e; }
  return null;
}

// The lists each answer file holds.
export const SHAPES = {
  request: ['reading{}', 'material{}', 'recent{}', 'prompts', 'spent'],
  concepts: ['first', 'seeds', 'treatments', 'treatments.*.opening', 'treatments.*.journey', 'treatments.*.copy', 'treatments.*.execution'],
  direction: ['subject.facts', 'subject.truth', 'subject.expectations', 'frames'],
  proposal: ['frames', 'frames.*.type.options', 'frames.*.motion.scores', 'frames.*.motion.scores.*.cues', 'frames.*.imagery'],
  taste: ['always', 'never', 'spend', 'hold', 'voice.pairs', 'ledger', 'borrows'],
  copy: ['sections!'],
  brief: ['always', 'never', 'type.options', 'imagery'],
  benchmark: ['map', 'supporting'],
  kit: ['sections!'],
  layout: ['sections!'],
  flow: ['acts!', 'signature.candidates'],
  plan: ['frames!', 'frames.*.treatment.execution'],
};
