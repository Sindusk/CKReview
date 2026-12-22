// The clerical work of a /refine-module session: pack a report for the analyst, fill implementer briefs, append rulings, check.
//   node .claude/skills/refine-module/tools/refine.js prepare <ff|wow> <code> "<fight>" [--pulls 1,3-5] [--out file]
//   node .claude/skills/refine-module/tools/refine.js brief <evidence.md> --questions 1,4 --module <path[,path]> --report <code> --game <ff|wow> --fight "<fight>" --answers <file>
//   node .claude/skills/refine-module/tools/refine.js rule <pins.jsonl> [--write] [--file <rulings.json>]
//   node .claude/skills/refine-module/tools/refine.js close <ff|wow> "<fight>" <mechanic...>   |   close --game <ff|wow>
//
// prepare  writes one markdown pack (default: the OS temp folder) and prints a summary under 3000 characters. Read a
//          part with python -I tools/docs.py <pack> "Pull 7" ("Rule rates", "Prior rulings", "Fight sheet", "Emitters").
//          Never fetches: a report that isn't on disk gets the fetch command to run. Detection is the app's own
//          (pull-errors.js, cross-pull passes included); only events up to the cutoff are listed.
// brief    prints briefs.md's Implementer template filled in (briefs.md is the only copy of the text). Answers are copied
//          verbatim for those questions only. Optional: --name, --rules a,b, --mechanics a,b, --pulls list, --jobmap text,
//          --pitfalls text, --budget n, --date YYYY-MM-DD; what isn't given is derived from the evidence and printed as
//          DERIVED on stderr. A field left empty prints "UNFILLED: ..." on stderr and exits 1.
// rule     one ruling per JSON line, {report, mechanic, boss, pull, mustFlag, mustNotFlag, note, date}, players as jobs.
//          Dry run unless --write. Append-only: existing rulings stay byte-identical; a duplicate or a contradiction
//          with one refuses the whole file.
// close    scoped validate.js --check --diff-only on the fight's reports on disk plus tsc, side by side; one verdict
//          under 2000 characters, exit 1 on any failure. --game checks every report of a game (cross-boss code; minutes).
// Prints and writes jobs, never names (the rulings file itself stores names, as validate.js needs).

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn, spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '../../../..');
process.chdir(ROOT); // pull-errors.js and the sample store resolve from the repo root
const { requireTsFromRoot } = require(path.join(ROOT, 'scripts/lib/require-ts'));
const { loadImported, applyCrossPull, splitDeaths, parsePulls, clock } = require('./pull-errors');
const { jobLabels } = require('./job-labels');
const SELF = 'node .claude/skills/refine-module/tools/refine.js';
const RULINGS = path.join(ROOT, 'expectations/rulings.json');

const fail = (msg) => { console.error(msg); process.exit(1); };
const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const clip = (s, n) => (s && s.length > n ? `${s.slice(0, n - 3)}...` : s ?? '');
const uniq = (xs) => [...new Set(xs)];
const byTime = (a, b) => a.timestamp - b.timestamp;

function parseOpts(argv, valued) {
  const pos = [], opt = {};
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith('--')) { pos.push(argv[i]); continue; }
    const k = argv[i].slice(2);
    if (!valued.includes(k)) { if (!['write'].includes(k)) fail(`unknown option --${k}`); opt[k] = true; continue; }
    if (argv[i + 1] === undefined) fail(`--${k} needs a value`);
    opt[k] = argv[++i];
  }
  return { pos, opt };
}
function docs(args) {
  const r = spawnSync('python', ['-I', path.join(ROOT, 'tools/docs.py'), ...args], { encoding: 'utf8', windowsHide: true, maxBuffer: 1 << 26 });
  if (r.status !== 0) fail(`docs.py ${args[0]} failed: ${clip(r.stderr, 300)}`);
  return r.stdout;
}

// ── Reports on disk ──
const sampleDir = (game, code) => path.join(ROOT, 'sampledata', game, code);
const metaOf = (game, code) => readJson(path.join(sampleDir(game, code), 'meta.json'));
const snapshotOf = (game, code) => { const f = path.join(ROOT, 'expectations', `${game}-${code}.json`); return fs.existsSync(f) ? readJson(f).errors : null; };
/** Pull numbers of a fight with a file on disk (a report may be fetched in part). */
function pullsOnDisk(game, code, fight) {
  const stem = fight.replace(/[^\w\s-]/g, '');
  const out = new Set();
  for (const f of fs.readdirSync(sampleDir(game, code))) {
    const m = f.match(/^(.*)_Pull(\d+)(P\d+)?\.json$/);
    if (m && (m[1] === stem || m[1] === fight || m[1].replace(/[^\w\s-]/g, '') === stem)) out.add(Number(m[2]));
  }
  return out;
}
function reportsOf(game, fight) {
  return fs.readdirSync(path.join(ROOT, 'sampledata', game)).filter((c) => {
    try { return metaOf(game, c).fights.some((f) => f.name === fight) && pullsOnDisk(game, c, fight).size > 0; } catch { return false; }
  });
}
/** Job labels from meta.json alone, for reports whose pulls aren't worth loading. */
function labelsFromMeta(game, code) {
  try {
    const m = metaOf(game, code);
    const { getFFJobByName } = requireTsFromRoot('lib/ffl-job-data.ts');
    const seen = new Set(m.fights.flatMap((f) => f.friendlyPlayers ?? []));
    const players = m.masterData.actors.filter((a) => a.type === 'Player' && seen.has(a.id))
      .map((a) => ({ name: a.name, className: game === 'ff' ? getFFJobByName(a.subType)?.name ?? a.subType : a.subType }));
    return jobLabels([{ players }], game);
  } catch { return null; }
}
function requireReport(game, code, fight) {
  if (!['ff', 'wow'].includes(game)) fail('game is ff or wow');
  if (!fs.existsSync(path.join(sampleDir(game, code), 'meta.json'))) {
    fail(`NOT ON DISK: ${code}. If this is the report under review (never a removed one, to re-check rulings), run:\n  node scripts/fetch-${game}-report.js ${code} ${game === 'ff' ? '--boss-exact' : '--boss'} "${fight}"`);
  }
  const names = uniq(metaOf(game, code).fights.map((f) => f.name));
  if (!names.includes(fight)) fail(`no fight "${fight}" in ${code}; it has: ${names.join(', ')}`);
  if (!pullsOnDisk(game, code, fight).size) fail(`NO PULLS ON DISK of "${fight}" in ${code}; run:\n  node scripts/fetch-${game}-report.js ${code} ${game === 'ff' ? '--boss-exact' : '--boss'} "${fight}"`);
}

/** The fight's sheet.ts (lib/mechanics/fight-sheet.ts), or null. */
function sheetFor(fight) {
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : e.name === 'sheet.ts' ? [path.join(d, e.name)] : []));
  for (const f of walk(path.join(ROOT, 'lib/mechanics'))) {
    const rel = path.relative(ROOT, f).replace(/\\/g, '/');
    try {
      const { SHEET } = requireTsFromRoot(rel);
      if (SHEET?.fight === fight) return { file: rel, ...SHEET };
    } catch (e) { console.error(`skipped ${rel}: ${clip(e.message, 120)}`); }
  }
  return null;
}

// ── prepare ──
/** Deaths with when (if ever) the player came back. */
function deathsWithRaise(pull, game) {
  const deaths = [...(pull.deathEvents ?? [])].sort(byTime);
  if (game === 'ff') {
    const { buildLife } = requireTsFromRoot('lib/mechanics/ffxiv/fru/common.ts');
    const life = buildLife(pull.players, deaths);
    return life.outIntervals.map((w) => ({ player: w.p.name, t: w.start + 100, back: Number.isFinite(w.end) ? w.end : undefined })).sort((a, b) => a.t - b.t);
  }
  const { rezzedAt } = requireTsFromRoot('lib/mechanics/wow/common.ts');
  return deaths.map((d) => {
    const next = deaths.find((o) => o.player === d.player && o.timestamp > d.timestamp)?.timestamp ?? Infinity;
    const p = pull.players.find((x) => x.name === d.player);
    return { player: d.player, t: d.timestamp, back: p ? rezzedAt(p, d.timestamp, next) ?? (Number.isFinite(next) ? next : undefined) : undefined };
  });
}

function analyzePull(pull, game, J) {
  const errors = [...pull.errors].sort(byTime);
  const cut = errors.find((e) => e.severity === 'Raid');
  const until = cut ? cut.timestamp : Infinity;
  const deaths = deathsWithRaise(pull, game);
  const cands = [];
  if (cut) cands.push({ t: cut.timestamp, why: `cutoff, ${J.sub(cut.name)}` });
  for (const e of errors) {
    if (e.severity !== 'Major') continue;
    const d = deaths.find((x) => x.t >= e.timestamp - 100 && x.t <= e.timestamp + 6000 && (x.player === e.player || e.description.includes(x.player)));
    if (!d) continue;
    cands.push({ t: e.timestamp, why: `${J.label(e.player) ?? '(raid)'} ${J.sub(e.name)}, ${J.label(d.player)} died${d.back ? `, raised ${clock(d.back)}` : ', never raised'}` });
    break;
  }
  const last = deaths.find((d) => d.back === undefined);
  if (last) cands.push({ t: last.t, why: `${J.label(last.player)} died, never raised` });
  const over = cands.sort((a, b) => a.t - b.t)[0];
  const early = errors.filter((e) => e !== cut && e.timestamp <= until);
  // Same rule at the same instant naming two or more players.
  const sets = [];
  for (const e of early.filter((x) => x.player)) {
    const s = sets.find((x) => x.rule === e.ruleId && Math.abs(x.t - e.timestamp) <= 300);
    if (s) { s.players.add(e.player); s.names.add(e.name); } else sets.push({ rule: e.ruleId, t: e.timestamp, players: new Set([e.player]), names: new Set([e.name]) });
  }
  const phase = (t) => {
    const s = (pull.phaseSegments ?? []).filter((x) => x.startMs <= t).pop();
    return s ? (pull.encounterPhases?.find((p) => p.id === s.phase)?.name ?? `P${s.phase}`) : null;
  };
  return { pull, cut, over, early, phase, sets: sets.filter((s) => s.players.size > 1), playerless: early.filter((e) => !e.player), ...splitDeaths(pull, game) };
}

/** Per rule: firings up to each pull's cutoff, against the pulls that reached its mechanic (exposure rows) or all pulls. */
function ruleRates(entries, fight, onDisk) {
  const mine = entries.filter((e) => e.boss === fight);
  // A snapshot can hold pulls whose files are gone.
  const pullCount = new Set([...onDisk, ...mine.map((e) => e.pull)]).size;
  const real = mine.filter((e) => e.severity);
  const cutOf = new Map();
  for (const e of real) if (e.severity === 'Raid') cutOf.set(e.pull, Math.min(cutOf.get(e.pull) ?? Infinity, e.t));
  const out = new Map();
  const get = (id) => out.get(id) ?? out.set(id, { n: 0, pulls: new Set(), reached: new Set() }).get(id);
  for (const e of real) if (e.t <= (cutOf.get(e.pull) ?? Infinity)) { const r = get(e.ruleId); r.n++; r.pulls.add(e.pull); }
  for (const e of mine) if (!e.severity) get(e.ruleId).reached.add(e.pull);
  for (const r of out.values()) r.denom = r.reached.size ? uniq([...r.reached, ...r.pulls]).length : pullCount;
  return out;
}

async function prepare(argv) {
  const { pos: [game, code, fight], opt } = parseOpts(argv, ['pulls', 'out']);
  if (!game || !code || !fight) fail(`usage: ${SELF} prepare <ff|wow> <code> "<fight>" [--pulls list] [--out file]`);
  requireReport(game, code, fight);
  const pulls = applyCrossPull(await loadImported(game, code)).filter((p) => p.name === fight);
  const J = jobLabels(pulls, game);
  const want = parsePulls(opt.pulls);
  const list = pulls.filter((p) => !want || want.has(p.pullNumber)).map((p) => analyzePull(p, game, J));
  if (!list.length) fail(`none of pulls ${opt.pulls} on disk; there are ${pulls.map((p) => p.pullNumber).join(' ')}`);
  const L = [], head = (t) => L.push('', `## ${t}`);
  const cutText = (a) => (a.cut ? `${clock(a.cut.timestamp)} ${J.sub(a.cut.name)} [${a.cut.ruleId}]` : a.pull.result === 'Kill' ? 'none (kill)' : 'NONE (a wipe without a cutoff)');
  const overText = (a) => (a.pull.result === 'Kill' ? 'kill' : a.over ? `${clock(a.over.t)} ${a.over.why}` : 'none found');

  L.push(`# ${fight}, ${code} (${game})`, 'Times MM:SS into the pull. "Over" is a CANDIDATE: the earliest of the first Major whose victim died, the first death',
    'no raise followed, and the cutoff. Check it against the wipe conditions below; a death everyone recovered from is not one.');
  head('Roster');
  L.push([...J.map.values()].sort().join(', '));
  head('Overview');
  for (const a of list) {
    const p = a.pull, end = a.phase(p.fightDuration);
    const open = [[a.sets.length, 'set'], [a.playerless.length, 'player-less'], [a.unexplained.length, 'unexplained death']].filter(([n]) => n).map(([n, w]) => `${n} ${w}`);
    L.push(`Pull ${p.pullNumber} ${p.result.toLowerCase()} ${clock(p.fightDuration)}${end ? ` ${end.split(':')[0]}` : ''} | cutoff ${a.cut ? clock(a.cut.timestamp) : '-'} | over? ${p.result !== 'Kill' && a.over ? clock(a.over.t) : '-'}${open.length ? ` | ${open.join(', ')}` : ''}`);
  }
  for (const a of list) {
    head(`Pull ${a.pull.pullNumber}`);
    L.push(`${a.pull.result}, ${clock(a.pull.fightDuration)}. Cutoff: ${cutText(a)}. CANDIDATE over point: ${overText(a)}`);
    const rows = [
      ...a.sets.map((s) => ({ t: s.t, s: `SET ${[...s.players].map(J.label).join(' + ')}: ${[...s.names].map(J.sub).join(' / ')} [${s.rule}]` })),
      ...a.playerless.map((e) => ({ t: e.timestamp, s: `NO PLAYER ${e.severity} ${J.sub(e.name)} [${e.ruleId}]: ${clip(J.sub(e.description), 160)}` })),
      ...a.unexplained.map((d) => ({ t: d.timestamp - 2000, s: `UNEXPLAINED DEATH ${J.label(d.player)}, killing blow: ${d.killingAbilityGameId ? `${J.sub(d.cause)} (${d.killingAbilityGameId})` : 'none'}` })),
      ...a.resetDeaths.map((d) => ({ t: d.timestamp - 2000, s: `reset death ${J.label(d.player)} (held Damage Down, no killing blow)` })),
    ].sort((x, y) => x.t - y.t);
    for (const r of rows) L.push(`- ${clock(r.t)}${a.over && a.pull.result !== 'Kill' && r.t > a.over.t + 100 ? ' (after over?)' : ''} ${r.s}`);
    const named = a.early.filter((e) => e.player && !a.sets.some((s) => s.rule === e.ruleId && Math.abs(s.t - e.timestamp) <= 300)).length;
    L.push(`${rows.length ? '' : 'Nothing open before the cutoff. '}${named} error(s) naming one player before the cutoff.`);
  }

  // Rule rates: snapshot against snapshots, so both sides are the same kind of output.
  const snap = snapshotOf(game, code);
  const others = reportsOf(game, fight).filter((c) => c !== code);
  const live = pulls.flatMap((p) => p.errors.map((e) => ({ boss: fight, pull: p.pullNumber, ruleId: e.ruleId, severity: e.severity, t: e.timestamp })));
  const here = ruleRates(snap ?? live, fight, pullsOnDisk(game, code, fight));
  const there = new Map();
  let compared = 0;
  for (const c of others) {
    const s = snapshotOf(game, c);
    if (!s) continue;
    compared++;
    for (const [id, r] of ruleRates(s, fight, pullsOnDisk(game, c, fight))) {
      const t = there.get(id) ?? there.set(id, { n: 0, denom: 0 }).get(id);
      t.n += r.n; t.denom += r.denom;
    }
  }
  const rates = [...here].filter(([, r]) => r.n).map(([id, r]) => {
    const o = there.get(id), exp = o?.n ? (o.n / o.denom) * r.denom : 0;
    return { id, r, o, ratio: (r.n + 0.5) / (exp + 0.5) };
  }).sort((a, b) => b.ratio - a.ratio);
  head('Rule rates');
  L.push(`Up to each pull's cutoff, per pull that reached the mechanic (all pulls when unknown); ${compared} other report(s) on disk, from snapshots, before cross-pull passes. Highest against the others first.`);
  if (!snap) L.push('No snapshot for this report: its side is live output (fallback rules differ).');
  for (const { id, r, o, ratio } of rates) {
    const pullsHit = [...r.pulls].sort((a, b) => a - b);
    L.push(`- ${id}: ${r.n} in ${r.denom} (Pull ${clip(pullsHit.join(' '), 40)}) | others ${o?.n ? `${o.n} in ${o.denom}` : 'never'} | x${ratio.toFixed(1)}`);
  }

  const rulings = JSON.parse(docs(['rulings', '--boss', fight, '--json']));
  head('Prior rulings');
  L.push(`${rulings.length} for this boss, ${rulings.filter((r) => r.report === code).length} for this report (first). + must flag, - must not. Full text: docs.py rulings --report <code> --pull N --full`);
  const labels = new Map([[code, J]]);
  // Older notes name players, some of them from removed reports: everyone any ruling pins, or who played this fight.
  const strangers = new Set((readJson(RULINGS).rulings ?? []).flatMap((r) => [...(r.mustFlag ?? []), ...(r.mustNotFlag ?? [])]).map((s) => s.player).filter(Boolean));
  const halves = new Map(); // FFXIV notes also use a first or last name alone
  if (game === 'ff') for (const n of strangers) for (const w of n.split(' ')) if (w.length > 3) halves.set(w, [...(halves.get(w) ?? []), n]);
  if (game === 'ff') for (const c of others) for (const n of labelsFromMeta(game, c)?.map.keys() ?? []) if (/ /.test(n) && n !== fight) strangers.add(n);
  for (const r of [...rulings].sort((a, b) => (b.report === code) - (a.report === code) || String(a.mechanic).localeCompare(b.mechanic) || String(a.date).localeCompare(b.date))) {
    if (!labels.has(r.report)) labels.set(r.report, labelsFromMeta(game, r.report));
    const K = labels.get(r.report);
    const named = [...(r.mustFlag ?? []), ...(r.mustNotFlag ?? [])].map((s) => s.player).filter(Boolean);
    const who = (n) => (K?.map.has(n) ? K.label(n) : 'a player');
    const full = (t) => [...named, ...strangers].reduce((s, n) => s.split(n).join(who(n)), K ? K.sub(t) : t);
    const scrub = (t) => full(t).replace(/\b[A-Z][\w-]{3,}/g, (w) => (halves.has(w) ? (halves.get(w).map(who).find((x) => x !== 'a player') ?? 'a player') : w));
    const spec = (s) => `${(s.ruleId ?? '').replace(/^(ffxiv|wow)-/, '')}${s.player ? ` ${who(s.player)}` : ''}`;
    L.push(`- ${r.report === code ? '' : `${r.report.slice(0, 4)} `}Pull ${r.pull ?? '*'} ${uniq([...(r.mustFlag ?? []).map((s) => `+${spec(s)}`), ...(r.mustNotFlag ?? []).map((s) => `-${spec(s)}`)]).join(' ')} :: ${clip(scrub(r.note ?? ''), r.report === code ? 110 : 60)}`);
  }

  const sheet = sheetFor(fight);
  head('Fight sheet');
  if (!sheet) L.push('No sheet.ts for this fight (lib/mechanics/fight-sheet.ts): ask for the priorities, spots and wipe conditions with the questions.');
  else {
    L.push(sheet.file, 'Wipe conditions:');
    for (const w of sheet.wipeConditions) L.push(`- [${w.status}]${w.phase ? ` ${w.phase}` : ''} ${w.mechanic}: ${w.endsPull}${w.recoverable ? ` Survivable: ${w.recoverable}` : ''}${w.ruleIds?.length ? ` (${w.ruleIds.join(', ')})` : ' (no rule)'}`);
    const drafts = sheet.priorities.filter((p) => p.status === 'draft' && (!p.reports || p.reports.includes(code)));
    L.push(`Draft priorities to confirm (${drafts.length}; draft wipe conditions are marked above):`);
    for (const p of drafts) L.push(`- ${p.mechanic}: ${p.rule}${p.order ? ` Order ${p.order.join(' ')}.` : ''} (${p.source})`);
    L.push(`Waiting signals (${sheet.waitingSignals.length}), seen too rarely to code; run each on this report:`);
    for (const s of sheet.waitingSignals) {
      L.push(`- ${s.mechanic}: ${s.signal} Values: ${s.values} Seen: ${s.seen.map((x) => `${x.report.slice(0, 4)} Pull ${x.pull} ${x.at}`).join(', ')}${s.seen.some((x) => x.report === code) ? ' (this report)' : ''}`);
      L.push(`  ${s.probe ? s.probe.replace(/<code>/g, code) : 'no probe'}`);
    }
  }

  const fired = uniq([...rates.map((r) => r.id), ...list.flatMap((a) => a.pull.errors.map((e) => e.ruleId))]).sort();
  head('Emitters');
  L.push('Rule id, file:line and function, with its line range: python -I tools/docs.py fn <file> <function>');
  if (fired.length) L.push(...docs(['rule', '--where', ...fired]).trim().split('\n').map((l) => `- ${l.replace(/lib\/mechanics\//g, '')}`));

  const out = path.resolve(opt.out ?? path.join(os.tmpdir(), `${code}-pack.md`));
  const text = `${L.join('\n')}\n`;
  fs.writeFileSync(out, text);

  const S = [`PACK ${out} (${text.length} chars)`,
    `${fight} ${code}: ${list.length} pull(s), ${list.filter((a) => a.pull.result === 'Kill').length} kill(s); ${rulings.length} prior rulings; ${compared} other reports; sheet ${sheet ? sheet.file : 'MISSING'}`];
  if (!snap) S.push(`NO SNAPSHOT: node scripts/validate.js --update sampledata/${game}/${code}`);
  const open = list.map((a) => ({ a, n: a.sets.length + a.playerless.length + a.unexplained.length })).filter((x) => x.n);
  S.push(`Open items before the cutoff, by pull: ${open.map((x) => `Pull ${x.a.pull.pullNumber} (${x.n})`).join(', ') || 'none'}`);
  const noCut = list.filter((a) => !a.cut && a.pull.result !== 'Kill').map((a) => a.pull.pullNumber);
  if (noCut.length) S.push(`Wipes without a cutoff: Pull ${noCut.join(' ')}`);
  S.push('Rules furthest above the other reports:', ...rates.slice(0, 5).map((r) => `  ${r.id} ${r.r.n} in ${r.r.denom}, others ${r.o?.n ? `${r.o.n} in ${r.o.denom}` : 'never'}`));
  if (sheet) S.push(`Sheet: ${sheet.waitingSignals.length} waiting signal(s), ${[...sheet.wipeConditions, ...sheet.priorities].filter((x) => x.status === 'draft').length} draft item(s)`);
  S.push('Read a part: python -I tools/docs.py <pack> "Pull N" | "Overview" | "Rule rates" | "Prior rulings" | "Fight sheet" | "Emitters"');
  console.log(clip(S.join('\n'), 2900));
}

// ── brief ──
/** The fenced block after a heading (or after the line holding `marker`). */
function fenced(lines, start, what) {
  const a = lines.findIndex((l, i) => i > start && l.startsWith('```'));
  const b = lines.findIndex((l, i) => i > a && l.startsWith('```'));
  if (start < 0 || a < 0 || b < 0) fail(`briefs.md: no fenced block for ${what}`);
  return lines.slice(a + 1, b).join('\n');
}
/** Numbered items at the line start ("3. ", "3) ", "Q3: ", "## Q3"), each to the next one, verbatim. */
function numbered(text) {
  const out = new Map();
  let cur = 0;
  for (const l of text.split(/\r?\n/)) {
    const m = l.match(/^(?:#+\s*)?(?:\*\*)?Q?(\d+)(?:[.):](?=\s|$)|\*\*|\s*$)/); // not "7:23 the DRK ..."
    if (m && Number(m[1]) > cur) out.set((cur = Number(m[1])), []);
    if (cur) out.get(cur).push(l);
  }
  return new Map([...out].map(([k, v]) => [k, v.join('\n').trimEnd()]));
}

function brief(argv) {
  const { pos: [evidence], opt } = parseOpts(argv, ['questions', 'module', 'report', 'game', 'fight', 'answers', 'name', 'rules', 'mechanics', 'pulls', 'jobmap', 'pitfalls', 'budget', 'date']);
  const missing = ['questions', 'module', 'report', 'game', 'fight', 'answers'].filter((k) => !opt[k]);
  if (!evidence || missing.length) fail(`usage: ${SELF} brief <evidence.md> --questions 1,4 --module <paths> --report <code> --game <ff|wow> --fight "<fight>" --answers <file>${missing.length ? `\nmissing: ${missing.map((m) => `--${m}`).join(' ')}` : ''}`);
  for (const f of [evidence, opt.answers]) if (!fs.existsSync(f)) fail(`no file ${f}`);
  const unfilled = [], derived = [];
  const qs = [...parsePulls(opt.questions)];
  const lines = fs.readFileSync(path.join(__dirname, '../briefs.md'), 'utf8').split(/\r?\n/);
  const template = fenced(lines, lines.findIndex((l) => /^## Implementer/.test(l)), '"## Implementer"');
  const rules = fenced(lines, lines.findIndex((l) => l.startsWith('**Reading rules')), 'the reading rules').replace(/<repo root>/g, () => ROOT.replace(/\\/g, '/'));

  // The evidence sections of these questions: rule ids and pulls come from them.
  const ev = fs.readFileSync(evidence, 'utf8').split(/\r?\n/);
  const section = (q) => {
    const a = ev.findIndex((l) => new RegExp(`^#+\\s+Q${q}\\b`).test(l));
    if (a < 0) { unfilled.push(`evidence for Q${q}: no "## Q${q}" heading in ${evidence}`); return ''; }
    const b = ev.findIndex((l, i) => i > a && /^#{1,2}\s/.test(l));
    return ev.slice(a, b < 0 ? undefined : b).join('\n');
  };
  const evText = qs.map(section).join('\n');
  const derive = (k, value, what) => {
    if (opt[k]) return opt[k];
    if (value) derived.push(`${k} = ${value}`); else unfilled.push(`${what} (--${k})`);
    return value || undefined;
  };
  const mods = opt.module.split(',').map((m) => {
    const file = [m, `${m}.ts`, `lib/mechanics/${m}`, `lib/mechanics/${m}.ts`].find((f) => fs.existsSync(path.join(ROOT, f)) && fs.statSync(path.join(ROOT, f)).isFile());
    if (!file) unfilled.push(`module path: no file for "${m}"`);
    return file ?? m;
  });
  const ruleIds = derive('rules', uniq((evText.match(/\b(?:ffxiv|wow|fallback)-[a-z0-9]+(?:-[a-z0-9]+)+/g) ?? [])).join(', '), 'rule ids: none named in the evidence sections');
  // Mechanic names: which harness entries emit these rules, from the snapshots on disk.
  const folders = reportsOf(opt.game, opt.fight);
  const wanted = new Set((ruleIds ?? '').split(/,\s*/));
  const mechs = opt.mechanics ? '' : uniq(folders.flatMap((c) => (snapshotOf(opt.game, c) ?? []).filter((e) => e.severity && wanted.has(e.ruleId)).map((e) => e.mechanic))).join(' ');
  const answers = numbered(fs.readFileSync(opt.answers, 'utf8'));
  for (const q of qs) if (!answers.has(q)) unfilled.push(`answer ${q}: not numbered in ${opt.answers}`);
  const mechanics = derive('mechanics', mechs, "validate.js mechanic names: no snapshot has these rules")?.replace(/,\s*/g, ' ');
  const rel = folders.filter((c) => c !== opt.report).map((c) => `sampledata/${opt.game}/${c}`);
  if (!folders.includes(opt.report)) unfilled.push(`report: ${opt.report} has no "${opt.fight}" pulls on disk`);
  const values = {
    'repo root': ROOT.replace(/\\/g, '/'),
    name: derive('name', mechanics?.replace(/ /g, ', '), 'mechanic group name'),
    'module paths, and only these': mods.join(', '),
    'rule ids': ruleIds,
    code: opt.report, game: opt.game, fight: opt.fight,
    'sampledata folders': rel.join(' ') || 'none',
    'job map lines relevant to these answers': opt.jobmap ?? 'the answers below already name jobs',
    answers: qs.filter((q) => answers.has(q)).map((q) => answers.get(q)).join('\n') || undefined,
    'evidence file path': path.resolve(evidence).replace(/\\/g, '/'),
    'Q numbers': qs.map((q) => `Q${q}`).join(', '),
    'the named sections for this mechanic': opt.pitfalls ?? "the sections its Index names for this mechanic's kinds",
    'mechanic(s)': mechanics,
    folders: [`sampledata/${opt.game}/${opt.report}`, ...rel].join(' '),
    list: derive('pulls', uniq([...evText.matchAll(/\bPulls? (\d+)/g)].map((m) => Number(m[1]))).sort((a, b) => a - b).join(','), 'pulls: none named in the evidence sections'),
    date: opt.date ?? new Date().toISOString().slice(0, 10),
  };
  const literal = new Set(['paths', 'n', 'reading rules']); // the agent's own placeholders, and the block pasted last
  const text = template.replace(/<([^<>]+)>/g, (whole, raw) => {
    const key = raw.replace(/\s+/g, ' ').trim();
    if (literal.has(key)) return whole;
    if (/^\d+$/.test(key)) return opt.budget ?? key; // the tool-call budget
    const k = Object.keys(values).find((v) => key === v || key.startsWith(`${v},`));
    if (!k) { unfilled.push(`<${key}>: briefs.md has a field this tool doesn't know`); return whole; }
    return values[k] ?? whole;
  }).replace('<reading rules>', () => rules);
  console.log(text);
  if (derived.length) console.error(`DERIVED (check): ${derived.join(' | ')}`);
  for (const u of uniq(unfilled)) console.error(`UNFILLED: ${u}`);
  if (unfilled.length) process.exitCode = 1;
}

// ── rule ──
const RULING_KEYS = ['report', 'mechanic', 'boss', 'pull', 'mustFlag', 'mustNotFlag', 'note', 'date'];
const SPEC_KEYS = ['ruleId', 'player', 'severity', 'name', 't'];
/** Every entry `narrow` matches is matched by `wide` too. */
const covers = (wide, narrow) => Object.entries(wide).every(([k, v]) => narrow[k] === v);
const sameScope = (a, b) => ['report', 'mechanic', 'boss', 'pull'].every((k) => a[k] === undefined || b[k] === undefined || a[k] === b[k]);
const canon = (r) => JSON.stringify([r.report, r.mechanic, r.pull, ...['mustFlag', 'mustNotFlag'].map((k) => (r[k] ?? []).map((s) => JSON.stringify(SPEC_KEYS.map((f) => s[f] ?? null))).sort())]);

function knownMechanics() {
  const list = spawnSync(process.execPath, ['scripts/validate.js', '--list'], { cwd: ROOT, encoding: 'utf8', windowsHide: true }).stdout;
  return new Set((list.match(/^Mechanics: (.*)$/m)?.[1] ?? '').split(', '));
}

async function rule(argv) {
  const { pos: [pins], opt } = parseOpts(argv, ['file']);
  if (!pins || !fs.existsSync(pins)) fail(`usage: ${SELF} rule <pins.jsonl> [--write] [--file <rulings.json>]`);
  const target = path.resolve(opt.file ?? RULINGS);
  const before = fs.readFileSync(target, 'utf8');
  const old = JSON.parse(before).rulings;
  const mechanics = knownMechanics();
  const problems = [], warnings = [], added = [], reports = new Map();
  const load = async (code) => {
    if (!reports.has(code)) {
      const game = ['ff', 'wow'].find((g) => fs.existsSync(path.join(sampleDir(g, code), 'meta.json')));
      reports.set(code, game ? { game, pulls: await loadImported(game, code) } : null);
    }
    return reports.get(code);
  };
  const rows = fs.readFileSync(pins, 'utf8').split(/\r?\n/).map((l, i) => [i + 1, l.trim()]).filter(([, l]) => l && !l.startsWith('#') && !l.startsWith('```'));
  for (const [n, l] of rows) {
    const bad = (m) => problems.push(`line ${n}: ${m}`);
    let r;
    try { r = JSON.parse(l); } catch (e) { bad(`not JSON (${clip(e.message, 80)})`); continue; }
    const start = problems.length;
    for (const k of Object.keys(r)) if (!RULING_KEYS.includes(k)) bad(`unknown field "${k}"`);
    for (const k of ['report', 'mechanic', 'boss', 'note', 'date']) if (typeof r[k] !== 'string' || !r[k]) bad(`"${k}" is missing`);
    if (!Number.isInteger(r.pull)) bad('"pull" must be a number');
    if (r.date && !/^\d{4}-\d{2}-\d{2}$/.test(r.date)) bad('"date" must be YYYY-MM-DD');
    if (r.mechanic && !mechanics.has(r.mechanic)) bad(`"${r.mechanic}" is not a validate.js mechanic`);
    for (const k of ['mustFlag', 'mustNotFlag']) {
      if (r[k] !== undefined && !Array.isArray(r[k])) { bad(`"${k}" must be an array`); r[k] = []; }
      for (const s of r[k] ?? []) {
        if (!s.ruleId) bad(`${k}: every item needs a ruleId`);
        for (const f of Object.keys(s)) if (!SPEC_KEYS.includes(f)) bad(`${k}: unknown field "${f}"`);
      }
    }
    if (!(r.mustFlag?.length || r.mustNotFlag?.length)) bad('nothing in mustFlag or mustNotFlag');
    if (problems.length > start) continue;
    const rep = await load(r.report);
    if (!rep) { bad(`${r.report} is not on disk (removed logs are not refetched): the ruling could never be checked`); continue; }
    const boss = rep.pulls.filter((p) => p.name === r.boss), pull = boss.find((p) => p.pullNumber === r.pull);
    if (!pull) { bad(`no Pull ${r.pull} of "${r.boss}" on disk in ${r.report}`); continue; }
    const J = jobLabels(boss, rep.game); // the labels --roster and --jobs print
    const nameOf = new Map([...J.map].map(([name, job]) => [job, name]));
    const resolve = (s) => {
      if (s.player == null) return { ...s };
      const name = nameOf.get(s.player) ?? (J.map.has(s.player) ? s.player : undefined);
      if (!name) { bad(`"${clip(s.player, 12)}" is not a job in this report (${[...nameOf.keys()].sort().join(' ')})`); return s; }
      if (!pull.players.some((p) => p.name === name)) bad(`${J.label(name)} is not in Pull ${r.pull}`);
      return { ...s, player: name };
    };
    const full = {};
    for (const k of RULING_KEYS) {
      if (k === 'mustFlag' || k === 'mustNotFlag') { if (r[k]?.length) full[k] = r[k].map(resolve); } else full[k] = r[k];
    }
    const leaked = [...J.map.keys()].filter((name) => r.note.includes(name));
    if (leaked.length) bad(`the note names ${leaked.map(J.label).join(', ')} by character: use the job`);
    for (const [i, o] of [...old, ...added.map((a) => a.full), full].entries()) {
      const label = i < old.length ? `existing ruling ${i + 1} (${o.date ?? ''} Pull ${o.pull ?? '*'})` : o === full ? 'itself' : 'an earlier line';
      if (o !== full && canon(o) === canon(full)) { bad(`duplicate of ${label}`); continue; }
      if (!sameScope(o, full)) continue;
      for (const [flags, nots] of [[o.mustFlag, full.mustNotFlag], [full.mustFlag, o.mustNotFlag]]) {
        for (const f of flags ?? []) for (const x of nots ?? []) if (covers(x, f)) bad(`contradicts ${label}: ${f.ruleId}${f.player ? ` ${J.label(f.player)}` : ''} must flag there and must not here, or the reverse`);
      }
    }
    if (problems.length === start) added.push({ n, full, J });
  }
  const ids = uniq(added.flatMap((a) => [...(a.full.mustFlag ?? []), ...(a.full.mustNotFlag ?? [])].map((s) => s.ruleId)));
  if (ids.length) for (const l of docs(['rule', '--where', ...ids]).split('\n')) if (/no emitter found/.test(l)) warnings.push(`no code emits ${l.split(' ')[0]}: typo?`);
  for (const a of added) console.log(`+ line ${a.n}: ${a.J.sub(JSON.stringify(a.full))}`);
  for (const w of warnings) console.log(`WARNING: ${w}`);
  if (problems.length) { for (const p of uniq(problems)) console.error(`REFUSED: ${p}`); fail('nothing written'); }
  if (!added.length) fail('no rulings in the file');

  // Text insertion after the last ruling, so every existing byte stays put.
  const tail = before.match(/\}(\s*\]\s*\}\s*)$/);
  if (!tail) fail(`${target}: doesn't end in a rulings array of objects`);
  const at = before.length - tail[1].length, eol = before.includes('\r\n') ? '\r\n' : '\n';
  const after = before.slice(0, at) + added.map((a) => `,${eol}    ${JSON.stringify(a.full)}`).join('') + before.slice(at);
  const now = JSON.parse(after).rulings;
  if (after.slice(0, at) !== before.slice(0, at) || now.length !== old.length + added.length || JSON.stringify(now.slice(0, old.length)) !== JSON.stringify(old)) fail('internal: existing rulings would change; nothing written');
  if (!opt.write) { console.log(`DRY RUN: ${added.length} ruling(s) would follow the ${old.length} in ${target}. Add --write to apply.`); return; }
  fs.writeFileSync(target, after);
  console.log(`WROTE ${added.length} ruling(s); ${old.length} existing unchanged, ${now.length} total.`);
}

// ── close ──
const run = (cmd, args) => new Promise((done) => {
  const p = spawn(cmd, args, { cwd: ROOT, windowsHide: true });
  let text = '';
  p.stdout.on('data', (d) => { text += d; });
  p.stderr.on('data', (d) => { text += d; });
  p.on('error', (e) => done({ code: 1, text: String(e) }));
  p.on('close', (code) => done({ code, text }));
});

async function close(argv) {
  const { pos: [game0, fight, ...mechs], opt } = parseOpts(argv, ['game']);
  const game = opt.game ?? game0;
  if (!['ff', 'wow'].includes(game) || (!opt.game && (!fight || !mechs.length))) fail(`usage: ${SELF} close <ff|wow> "<fight>" <mechanic...>   |   close --game <ff|wow>`);
  const codes = opt.game ? [] : reportsOf(game, fight);
  if (!opt.game && !codes.length) fail(`no report on disk has "${fight}"`);
  const known = knownMechanics(), odd = mechs.filter((m) => !known.has(m)); // validate.js ignores a name it doesn't know
  if (odd.length) fail(`not a validate.js mechanic: ${odd.join(' ')} (node scripts/validate.js --list)`);
  const began = Date.now();
  const [val, tsc] = await Promise.all([
    run(process.execPath, ['scripts/validate.js', '--check', '--diff-only', ...(opt.game ? ['--game', game] : [...mechs, ...codes.map((c) => `sampledata/${game}/${c}`)])]),
    run(process.execPath, ['node_modules/typescript/bin/tsc', '--noEmit']),
  ]);
  const counts = { '+': 0, '-': 0, '~': 0 }, diffs = [], broken = [], ok = [], failed = [];
  let J = null, code = '';
  const plain = (l) => (J ? J.sub(l) : l).replace(/ t=(\d+)/g, (_, t) => ` ${clock(Number(t))}`);
  for (const l of val.text.split(/\r?\n/)) {
    const m = l.match(/^CHECK (ff|wow)-(\w+): (.*)$/);
    if (m) {
      code = m[2]; J = labelsFromMeta(m[1], code);
      if (/^OK/.test(m[3])) ok.push(code); else failed.push(`${code}: ${/^NO BASELINE/.test(m[3]) ? `NO BASELINE (validate.js --update sampledata/${m[1]}/${code})` : clip(m[3], 90)}`);
    } else if (/^ {2}[+~-] /.test(l)) { counts[l[2]]++; diffs.push(`${code.slice(0, 4)} ${plain(l.trim())}`); }
    else if (/^ {2}RULING VIOLATED/.test(l)) broken.push(`${code.slice(0, 4)} ${plain(l.trim())}`);
  }
  const types = tsc.text.split(/\r?\n/).filter((l) => /error TS/.test(l));
  // Exit codes decide; a crash with no parsed failure still fails, with its last lines.
  const pass = val.code === 0 && tsc.code === 0;
  const S = [`${pass ? 'PASS' : 'FAIL'} ${opt.game ? `all of ${game}` : `${fight} [${mechs.join(' ')}]`}: ${ok.length + failed.length} report(s), ${ok.length} clean, ${Math.round((Date.now() - began) / 1000)}s`,
    `diffs +${counts['+']} -${counts['-']} ~${counts['~']} | ruling violations ${broken.length} | tsc ${tsc.code === 0 ? 'ok' : `${types.length} error(s)`}`];
  for (const f of failed.slice(0, 5)) S.push(`  ${f}`);
  for (const b of broken.slice(0, 4)) S.push(`  ${clip(b, 230)}`);
  for (const d of diffs.slice(0, 5)) S.push(`  ${clip(d, 150)}`);
  if (diffs.length > 5) S.push(`  ... ${diffs.length - 5} more diffs (validate.js --check --diff-only)`);
  for (const t of types.slice(0, 3)) S.push(`  ${clip(t, 170)}`);
  if (val.code !== 0 && !failed.length && !broken.length) S.push(`  validate.js stopped: ${clip(val.text.trim().split('\n').slice(-4).join(' | '), 300)}`);
  if (tsc.code !== 0 && !types.length) S.push(`  tsc stopped: ${clip(tsc.text.trim(), 200)}`);
  console.log(clip(S.join('\n'), 1950));
  if (!pass) process.exitCode = 1;
}

const [cmd, ...rest] = process.argv.slice(2);
const commands = { prepare, brief, rule, close };
if (!commands[cmd]) fail(`usage: ${SELF} <prepare|brief|rule|close> ... (python -I tools/docs.py tools refine.js)`);
Promise.resolve(commands[cmd](rest)).catch((e) => fail(e.stack ?? String(e)));
