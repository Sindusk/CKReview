// Shared helpers for the tools/ffxiv probes (not a command): load one report's pulls, parse args.
//   const { load, parseArgs, ivs, mmss } = require('<tools>/ffxiv/kit.js');
//   const { ps, all, J } = load(code, boss, pullSet)   // ps: chosen pulls, all: every pull, J: jobLabels (J.label(name) -> job)
//   posAt(pull, player, t, windowMs) -> { x, y, age } | undefined   // yalms from centre, +x east, +y south
//   parseArgs(argv) -> { pos: [...], pulls: Set|null, limit: number, flags: Set }
// Pull lists are the app's numbers: 15,18,30-33. Read-only. The API on one screen: python -I tools/docs.py kit

const fs = require('fs');
const path = require('path');
const SK = path.resolve(__dirname, '../../.claude/skills');
const { pulls, mmss, requireTsFromRoot, ROOT } = require(path.join(SK, 'build-module/tools/probe-pulls.js'));
const { jobLabels } = require(path.join(SK, 'refine-module/tools/job-labels.js'));
const { buildActorMap } = require(path.join(ROOT, 'scripts/lib/load-report-folder'));
const { buildFFPlayerPositionSamples } = require(path.join(ROOT, 'scripts/lib/build-ff-players'));

function parsePullSet(s) {
  if (!s) return null;
  const out = new Set();
  for (const part of s.split(',')) {
    const [a, b] = part.split('-').map(Number);
    for (let n = a; n <= (b || a); n++) out.add(n);
  }
  return out;
}

function parseArgs(argv) {
  const pos = [], flags = new Set();
  let limit = Infinity;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--limit') limit = Number(argv[++i]);
    else if (argv[i].startsWith('--')) flags.add(argv[i]);
    else pos.push(argv[i]);
  }
  return { pos, flags, limit, pulls: parsePullSet(pos.find((x) => /^[\d,-]+$/.test(x) && x.length < 12)) };
}

function load(code, boss, want) {
  const all = [...pulls({ game: 'ff', reports: { X: code }, boss })];
  if (!all.length) { console.log(`no ${boss} pulls in sampledata/ff/${code}`); process.exit(1); }
  const J = jobLabels(all, 'ff');
  const actors = buildActorMap(JSON.parse(fs.readFileSync(path.join(ROOT, 'sampledata/ff', code, 'meta.json'), 'utf8')));
  for (const p of all) p.positionSamples = buildFFPlayerPositionSamples(p.raw, actors); // their own hits on the boss
  return { ps: all.filter((p) => !want || want.has(p.n)), all, J };
}

// Where a player stood at t: { x, y, age } in yalms from the arena centre (+x east, +y south), from every stream
// player-position.ts reads plus the pull's positionSamples; the newest sample at or before t, at most windowMs old
// (age in ms, to 50), or undefined. pl: a pull from load().
function posAt(pl, player, t, windowMs = 2000) {
  const { findPlayerPosition } = requireTsFromRoot('lib/mechanics/player-position.ts');
  const find = (ms) => findPlayerPosition(player, t, { windowMs: ms, direction: 'atOrBefore', positionSamples: pl.positionSamples });
  const p = find(windowMs);
  if (!p) return undefined;
  let lo = 0, hi = Math.ceil(windowMs / 50); // smallest window that still finds it = its age
  while (lo < hi) { const mid = (lo + hi) >> 1; if (find(mid * 50)) hi = mid; else lo = mid + 1; }
  const { ARENA_CENTER } = requireTsFromRoot('lib/mechanics/geometry.ts');
  return { x: (p.x - ARENA_CENTER) / 100, y: (p.y - ARENA_CENTER) / 100, age: lo * 50 };
}

// Debuff intervals [{start,end}] for one status id on one player.
function ivs(p, id) {
  const out = [];
  let s;
  for (const e of p.debuffs.filter((e) => e.abilityId === id).sort((a, b) => a.timestamp - b.timestamp)) {
    if (e.debuffStatus === 'applied') { if (s === undefined) s = e.timestamp; }
    else if (e.debuffStatus === 'removed' && s !== undefined) { out.push({ start: s, end: e.timestamp }); s = undefined; }
  }
  if (s !== undefined) out.push({ start: s, end: Infinity });
  return out;
}

module.exports = { load, posAt, parseArgs, parsePullSet, ivs, mmss, requireTsFromRoot, ROOT };
