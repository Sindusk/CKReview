// FFXIV: who stood off their usual spot when an event resolved, against this report's own clean resolutions of it.
//   node tools/ffxiv/spots.js <code> "<fight>" <abilityId[,id]> [pulls] [--before ms] [--frame boss|arena|<castId>]
//        [--slots] [--by <statusId[,id]>] [--all] [--gap ms]
// One line per resolution (Pull N MM:SS): the players further off than the printed threshold (clean p95), with
// position (yalms from the arena centre, +x east, +y south; frames other than arena are rotated so the reference is
// north), distance and sample age. --all lists everyone. "spread too wide" = no usual spot: don't read an offset.
// Default: each player against their own median. --slots: against the nearest spot ANY player uses in clean
// resolutions, for mechanics that hand out assignments at random.
//
// --before ms   read positions this long before the hit (default 0: the newest sample at or before it, up to 2s old)
// --frame       arena (default); boss: rotated to the facing of the actor with the most max HP, by its last cast
//               before the hit; <castId>: to the caster of that cast nearest the hit (its bearing from centre when it
//               stands 5y+ out, else its facing), e.g. an eye or an add that sets the mechanic's direction. With
//               --slots a pull without the reference is turned to fit the spots; otherwise it is skipped
// --by          keep separate usual spots per which of these statuses is on anyone at the hit (pull-wide variants,
//               e.g. Mid / Remote Glitch)
// --with        add these reports' clean resolutions to the usual spots (same raid and strategy only)
// --gap ms      hits further apart than this are separate resolutions (default 1500); the 1st, 2nd ... of a pull
//               are compared with the same number in other pulls (not with --slots, where they pool)
//
// Clean resolution: nobody died within 5s after it and nobody got a Damage Down within 4s. Leave-one-out: a clean
// resolution is never measured against itself.
// Limits: a usual spot needs 3 clean samples; a player whose own clean spread (median distance) is over 4y has no
// usual spot. An offset says where someone stood, not whose fault it was: a partner may have adjusted to them.

const { load, posAt, parsePullSet, ivs, mmss, requireTsFromRoot } = require('./kit.js');

const MIN_CLEAN = 3, WIDE = 4, SLOT_R = 3, MIN_THRESHOLD = 2, STALE = 2000;
const argv = process.argv.slice(2);
const val = {}, flags = new Set(), pos = [];
for (let i = 0; i < argv.length; i++) {
  if (['--before', '--frame', '--by', '--gap', '--with'].includes(argv[i])) val[argv[i].slice(2)] = argv[++i];
  else if (argv[i].startsWith('--')) flags.add(argv[i]);
  else pos.push(argv[i]);
}
const [code, fight, idArg, pullArg] = pos;
if (!code || !fight || !/^\d+(,\d+)*$/.test(idArg ?? '')) {
  console.log('usage: spots.js <code> "<fight>" <abilityId[,id]> [pulls] [--before ms] [--frame boss|arena|<castId>] [--slots] [--by <statusId,..>] [--all] [--gap ms]');
  process.exit(1);
}
const ids = new Set(idArg.split(',').map(Number)), want = parsePullSet(pullArg);
const before = Number(val.before ?? 0), gap = Number(val.gap ?? 1500), frame = val.frame ?? 'arena';
const by = (val.by ?? '').split(',').filter(Boolean).map(Number);
const { facingToCompassBearing } = requireTsFromRoot('lib/mechanics/geometry.ts');
const { DAMAGE_DOWN, bodyHit } = requireTsFromRoot('lib/mechanics/ffxiv/fru/common.ts');
const { all, J } = load(code, fight);
const others = (val.with ?? '').split(',').filter((c) => c && c !== code).flatMap((c) => load(c, fight).all.map((p) => Object.assign(p, { other: true })));

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const medPt = (ps) => ({ x: median(ps.map((p) => p.x)), y: median(ps.map((p) => p.y)) });
const f1 = (v) => (Math.abs(v) < 0.05 ? 0 : v).toFixed(1);

// Compass bearing (deg) of the frame's reference at t, or undefined.
function bearing(pl, t) {
  if (frame === 'arena') return 0;
  const faced = pl.casts.filter((c) => c.facing !== undefined && c.x !== undefined);
  let c;
  if (frame === 'boss') {
    const top = Math.max(...faced.map((x) => x.maxHitPoints ?? 0));
    c = faced.filter((x) => (x.maxHitPoints ?? 0) === top && x.timestamp <= t && x.timestamp > t - 15000).pop();
    return c && facingToCompassBearing(c.facing);
  }
  c = faced.filter((x) => x.abilityId === Number(frame) && Math.abs(x.timestamp - t) < 15000).sort((a, b) => Math.abs(a.timestamp - t) - Math.abs(b.timestamp - t))[0];
  if (!c) return undefined;
  const dx = c.x / 100 - 100, dy = c.y / 100 - 100;
  return Math.hypot(dx, dy) >= 5 ? (Math.atan2(dx, -dy) * 180) / Math.PI : facingToCompassBearing(c.facing);
}
const rotate = (p, deg) => { const r = (-deg * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r); return { ...p, x: p.x * c - p.y * s, y: p.x * s + p.y * c }; };

// Every resolution in every pull.
let res = [];
let noFrame = 0;
for (const pl of [...all, ...others]) {
  let times = pl.players.flatMap((p) => p.damageTaken.filter((e) => ids.has(e.abilityId) && !bodyHit(e)).map((e) => e.timestamp));
  if (!times.length) times = pl.casts.filter((c) => ids.has(c.abilityId)).map((c) => c.timestamp);
  times.sort((a, b) => a - b);
  const starts = times.filter((t, i) => i === 0 || t - times[i - 1] > gap);
  starts.forEach((t, k) => {
    const deg = bearing(pl, t);
    if (deg === undefined && pl.other) return;
    if (deg === undefined) { noFrame++; if (!flags.has('--slots')) return; }
    const died = pl.deaths.filter((d) => d.timestamp > t && d.timestamp <= t + 5000);
    const dd = pl.players.filter((p) => p.debuffs.some((e) => e.abilityId === DAMAGE_DOWN && e.debuffStatus === 'applied' && e.timestamp >= t - 200 && e.timestamp <= t + 4000));
    const spots = new Map();
    const end = starts[k + 1] ?? Infinity;
    for (const p of pl.players) {
      // Their own hit when they took one (a few ms to 1s after the first), else the first hit.
      const own = p.damageTaken.find((e) => ids.has(e.abilityId) && !bodyHit(e) && e.timestamp >= t && e.timestamp < end)?.timestamp ?? t;
      const q = posAt(pl, p, own - before, STALE);
      if (q) spots.set(p.name, rotate(q, deg ?? 0));
    }
    const variant = by.filter((id) => pl.players.some((p) => ivs(p, id).some((w) => w.start <= t && w.end >= t))).join('+');
    res.push({ n: pl.n, other: pl.other, t, k: flags.has('--slots') ? 0 : k, variant, spots, fit: deg === undefined, clean: deg !== undefined && !died.length && !dd.length, died, dd });
  });
}
if (!res.length) { console.log(`no hit or cast of ${idArg} in ${fight} pulls of ${code}${noFrame ? ` with a ${frame} frame (${noFrame} without)` : ''}`); process.exit(0); }
const pool = res.filter((r) => r.clean); // --with's clean resolutions included
res = res.filter((r) => !r.other);
const clean = res.filter((r) => r.clean);
const peers = (r) => pool.filter((c) => c !== r && c.k === r.k && c.variant === r.variant);

// Spots any player uses: densest clean cluster first, then the rest.
const slotCache = new Map();
function slotsFor(r) {
  const key = `${r.variant}|${r.clean ? res.indexOf(r) : ''}`;
  if (slotCache.has(key)) return slotCache.get(key);
  let pts = peers(r).flatMap((c) => [...c.spots.values()]);
  const slots = [];
  while (pts.length && slots.length < 12) {
    const near = pts.map((p) => pts.filter((q) => dist(p, q) <= SLOT_R));
    const best = near.reduce((a, b) => (b.length > a.length ? b : a));
    if (best.length < MIN_CLEAN) break;
    const c = medPt(best);
    slots.push({ ...c, n: best.length });
    pts = pts.filter((p) => dist(p, c) > SLOT_R && !best.includes(p));
  }
  slotCache.set(key, slots);
  return slots;
}
// No frame reference in this pull (the add never cast): the 15-degree turn that puts the most players on spots.
for (const r of res.filter((x) => x.fit)) {
  const s = slotsFor(r), pts = [...r.spots];
  if (!s.length) continue;
  const turns = Array.from({ length: 24 }, (_, i) => new Map(pts.map(([n, p]) => [n, rotate(p, i * 15)])));
  const cost = (m) => [...m.values()].reduce((a, p) => a + Math.min(SLOT_R * 2, ...s.map((q) => dist(p, q))), 0);
  r.spots = turns.reduce((a, b) => (cost(b) < cost(a) - 0.01 ? b : a));
}
// Spots nobody stood within WIDE of, and spots two or more players share: a wrong assignment, not a sloppy one.
function occupancy(r) {
  const s = slotsFor(r), at = s.map(() => []);
  for (const [n, p] of r.spots) {
    const i = s.reduce((a, q, k) => (dist(p, q) < dist(p, s[a]) ? k : a), 0);
    if (s.length && dist(p, s[i]) <= SLOT_R * 2) at[i].push(J.label(n));
  }
  const xy = (q) => `(${f1(q.x)}, ${f1(q.y)})`;
  const empty = s.filter((q) => ![...r.spots.values()].some((p) => dist(p, q) <= WIDE)).map(xy);
  const doubled = s.map((q, i) => (at[i].length > 1 ? `${xy(q)} ${at[i].join('+')}` : '')).filter(Boolean);
  return [doubled.length && `same spot ${doubled.join(', ')}`, empty.length && `empty spots ${empty.join(' ')}`,
    s.length < r.spots.size && `ONLY ${s.length} KNOWN SPOTS for ${r.spots.size} players: offsets unreliable, add --with <other report>`].filter(Boolean).join('; ');
}
function off(r, name) {
  const p = r.spots.get(name);
  if (!p) return { why: 'no position' };
  if (flags.has('--slots')) {
    const s = slotsFor(r);
    if (!s.length) return { why: 'too few clean' };
    const usual = s.reduce((a, b) => (dist(p, b) < dist(p, a) ? b : a));
    return { p, usual, d: dist(p, usual) };
  }
  const own = peers(r).map((c) => c.spots.get(name)).filter(Boolean);
  if (own.length < MIN_CLEAN) return { p, why: 'too few clean' };
  const usual = medPt(own), spread = median(own.map((q) => dist(q, usual)));
  return spread > WIDE ? { p, why: 'spread too wide', spread } : { p, usual, spread, d: dist(p, usual) };
}
const cleanOffs = clean.flatMap((r) => [...r.spots.keys()].map((n) => off(r, n))).filter((o) => o.d !== undefined).map((o) => o.d).sort((a, b) => a - b);
const p95 = cleanOffs.length ? cleanOffs[Math.min(cleanOffs.length - 1, Math.floor(cleanOffs.length * 0.95))] : undefined;
const threshold = p95 === undefined ? undefined : Math.max(MIN_THRESHOLD, p95);

const mode = flags.has('--slots') ? "nearest spot anyone uses" : 'own usual spot';
console.log(`${fight} ${idArg}, frame ${frame}, vs ${mode}: ${res.length} resolutions, ${clean.length} clean${noFrame ? `, ${noFrame} ${flags.has('--slots') ? 'fitted' : 'skipped'} (no ${frame} reference)` : ''}`);
if (threshold !== undefined) console.log(`threshold ${f1(threshold)}y (clean p95 ${f1(p95)}y, median ${f1(median(cleanOffs))}y, n ${cleanOffs.length})`);
if (flags.has('--slots')) {
  for (const v of new Set(res.map((r) => r.variant))) {
    const s = slotsFor({ variant: v, k: 0, clean: false });
    console.log(`spots${v ? ` [${v}]` : ''}: ${s.map((c) => `(${f1(c.x)}, ${f1(c.y)}) x${c.n}`).join('  ') || 'none (too few clean)'}`);
  }
}
if (flags.has('--slots')) console.log(`note: shows who stood between spots or shared one, NOT who took someone else's spot.${/omega protocol/i.test(fight) && ids.has(31535) ? ' For Party Synergy blame use tools/ffxiv/top/top-probes.js fire-spots <code> <pulls> (it knows the raid\'s order).' : ' Whose spot it was needs the raid\'s assignments (the fight sheet).'}`);
const verdicts = clean.flatMap((r) => [...r.spots.keys()].map((n) => off(r, n)));
const wide = verdicts.filter((o) => o.why === 'spread too wide').length, few = verdicts.filter((o) => o.why === 'too few clean').length;
const top = /omega protocol/i.test(fight) && ids.has(31535) ?' TOP: tools/ffxiv/top/top-probes.js fire-spots reads the learned Party Synergy order.' : '';
if (threshold === undefined) console.log(clean.length < MIN_CLEAN ? `TOO FEW CLEAN resolutions (${clean.length}, need ${MIN_CLEAN + 1}): no usual spots, positions only.` : `SPREAD TOO WIDE for everyone: assignments look random; try --frame, --by or --slots, or the fight's own probe.${top}`);
else if (wide + few > verdicts.length / 2) console.log(`MOSTLY NO USUAL SPOT (${wide} of ${verdicts.length} clean readings spread too wide, ${few} too few): assignments look random; offsets below cover the rest only. Try --frame, --by, --slots, or the fight's own probe.${top}`);
else if (threshold > 2 * WIDE) console.log(`SPREAD TOO WIDE to trust: clean players stand up to ${f1(p95)}y off. Try --frame, --by, --slots, or the fight's own probe.${top}`);

const all8 = flags.has('--all');
let lines = 0;
for (const r of res) {
  if (want && !want.has(r.n)) continue;
  if (++lines > 60) { console.log('... more resolutions (give pulls)'); break; }
  const rows = [...r.spots.keys()].map((n) => ({ n, o: off(r, n) }));
  const text = ({ n, o }) => `${J.label(n)} ${o.d === undefined ? o.why : `${f1(o.d)}y off`} at (${f1(o.p.x)}, ${f1(o.p.y)})${o.usual ? ` usual (${f1(o.usual.x)}, ${f1(o.usual.y)})` : ''} age ${(o.p.age / 1000).toFixed(1)}s`;
  const outcome = r.clean ? 'clean' : [r.died.length && `died: ${r.died.map((d) => J.label(d.player)).join(' ')}`, r.dd.length && `DD: ${r.dd.map((p) => J.label(p.name)).join(' ')}`].filter(Boolean).join('; ');
  const head = `Pull ${r.n} ${mmss(r.t)}${r.k ? ` #${r.k + 1}` : ''}${r.variant ? ` [${r.variant}]` : ''} (${outcome}${r.fit ? '; no frame reference, turned to fit the spots' : ''})`;
  const free = flags.has('--slots') && !r.clean ? occupancy(r) : '';
  if (all8) { console.log(head + (free ? ` | ${free}` : '')); for (const x of rows.sort((a, b) => (b.o.d ?? -1) - (a.o.d ?? -1))) console.log(`  ${text(x)}`); continue; }
  const offs = rows.filter((x) => x.o.d !== undefined && x.o.d > threshold).sort((a, b) => b.o.d - a.o.d);
  const unread = rows.filter((x) => x.o.d === undefined).length;
  console.log(`${head}: ${offs.map(text).join('; ') || (unread === rows.length ? 'no usual spot for anyone' : 'nobody over the threshold')}${unread && unread < rows.length ? ` [${unread} without a usual spot]` : ''}${free ? ` | ${free}` : ''}`);
}
