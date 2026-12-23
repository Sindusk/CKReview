// scripts/check-ffxiv-kit.js: self-check of the FFXIV kit registry and its
// support gate (lib/ffxiv-kit.ts). Exits 1 when any check fails.
//
//   1. Today's jobs resolve to a Reborn kit with rules, and the registry's
//      ids are the ones the xivanalysis tables and the mitigation catalog have.
//   2. Bastion, Zephyr and an unknown job get a slot, a kit-less player and
//      no advice.
//   3. A real kill (Vamp Fatale, report jN3XDrf2z8PmLgRJ, needs its
//      sampledata) analysed three ways: as logged (advice for everyone), with
//      three players on those jobs (none for them, unchanged mechanics for
//      all), and dated after Evercold's start (none for anyone). Damage
//      dealt, deaths, casts and hits stay the same in all three.
//   4. From early access on: level-100 fights sync to 100 (judged exactly as
//      at the cap today), new content doesn't use the level-100 stat
//      formulas, and buffs nobody has listed are fetched.
//
// Usage: node scripts/check-ffxiv-kit.js

const { requireTsFromRoot } = require('./lib/require-ts');
const { loadPulls } = require('./lib/load-sample-pull');
const kit = requireTsFromRoot('lib/ffxiv-kit.ts');
const jobs = requireTsFromRoot('lib/ffl-job-data.ts');
const xiva = requireTsFromRoot('lib/damage/ffxiv/xiva-data.ts');
const patches = requireTsFromRoot('lib/damage/ffxiv/patches.ts');
const modes = requireTsFromRoot('lib/ffxiv-mode.ts');
const buffs = requireTsFromRoot('lib/damage/ffxiv/buff-stream.ts');
const { JOB_CHECKS } = requireTsFromRoot('lib/damage/ffxiv/jobs/index.ts');
const roles = requireTsFromRoot('lib/mechanics/ffxiv/roles.ts');
const an = requireTsFromRoot('lib/mitigation/analyze.ts');
const pl = requireTsFromRoot('lib/mitigation/plan.ts');
const fi = requireTsFromRoot('lib/mitigation/findings.ts');
const nt = requireTsFromRoot('lib/mitigation/notes.ts');
const tk = requireTsFromRoot('lib/mitigation/tanking.ts');
const tp = requireTsFromRoot('lib/mitigation/tanking-plan.ts');
const { FFXIV_MITIGATION: G } = requireTsFromRoot('lib/mitigation/ffxiv-catalog.ts');
const lt = requireTsFromRoot('lib/log-transforms.ts', { './log-auth': {} });

const CODE = 'jN3XDrf2z8PmLgRJ';
const BEFORE = Date.UTC(2026, 11, 1);
const AFTER = Date.UTC(2027, 2, 1);
const NEW_JOBS = { Tank: 'Bastion', DPS: 'Zephyr', Healer: 'SomeFutureJob' };

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `: ${detail}` : ''}`);
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const pullAt = (t) => ({ game: 'ffxiv', reportStartedAt: t, players: [] });

function registry() {
  const known = Object.values(jobs.FF_JOB_BY_NAME).map((j) => j.name).filter((n) => !NEW_JOBS.Tank.includes(n) && n !== NEW_JOBS.DPS);
  const bad = known.filter((job) => [undefined, BEFORE].some((t) => {
    const k = kit.kitOf(pullAt(t), { className: job });
    return k?.mode !== 'reborn' || kit.unsupportedKit(pullAt(t), { className: job }, 'damage') || kit.unsupportedKit(pullAt(t), { className: job }, 'mitigation');
  }));
  check(`${known.length} current jobs have a supported Reborn kit`, bad.length === 0, bad.join(', '));
  check('every job with damage checks has one', Object.keys(JOB_CHECKS).every((j) => known.includes(j)));

  const A = xiva.XIVA_ACTIONS, S = xiva.XIVA_STATUSES;
  const byName = (table, name) => Object.values(table).filter((x) => x.name === name).map((x) => x.id);
  const wrong = [];
  for (const k of kit.JOB_KITS) {
    for (const i of k.invulns) {
      if (!i.actionIds.every((id) => byName(A, i.name).includes(id))) wrong.push(`${k.job} ${i.name}`);
      if (!i.statuses.every((s) => byName(S, s.name).includes(s.id))) wrong.push(`${k.job} ${i.name} status`);
    }
    // Royal Guard's status isn't in xivanalysis's tables (read from a log).
    const stanceStatus = byName(S, k.stance?.name);
    if (k.stance && !(byName(A, k.stance.name).includes(k.stance.onActionId)
      && (k.stance.name === 'Royal Guard' ? stanceStatus.length === 0 : stanceStatus.includes(k.stance.statusId))
      && byName(A, `Release ${k.stance.name}`).includes(k.stance.offActionId))) wrong.push(`${k.job} stance`);
    for (const a of [...k.raises, ...k.knockbackImmunity]) {
      if (!byName(A, a.name).includes(a.actionId) || (a.statusId && !byName(S, a.name).includes(a.statusId))) wrong.push(`${k.job} ${a.name}`);
    }
  }
  check('registry ids match the xivanalysis tables', wrong.length === 0, wrong.join(', '));

  // What the modules held before the registry.
  const invulns = Object.fromEntries([...kit.INVULN_BY_ACTION].map(([id, i]) => [id, i.name]));
  check('invulnerability casts as TOP P1 had them', same(invulns, { 30: 'Hallowed Ground', 43: 'Holmgang', 3638: 'Living Dead', 16152: 'Superbolide' }));
  check('invulnerability buffs as Ultima Kefka had them',
    ['Hallowed Ground', 'Living Dead', 'Walking Dead', 'Superbolide', 'Holmgang'].every(kit.isInvulnBuffName) && !kit.isInvulnBuffName('Undead Rebirth'));
  check('stance ids as the enmity model had them', same([...kit.STANCE_STATUS_IDS].sort(), [1000079, 1000091, 1000743, 1001833])
    && same([...kit.STANCE_ON_ACTION_IDS].sort((a, b) => a - b), [28, 48, 3629, 16142])
    && same([...kit.STANCE_OFF_ACTION_IDS].sort(), [32065, 32066, 32067, 32068]));
}

function gate() {
  check('Evercold starts at its own patch', patches.patchOf(pullAt(AFTER)) === patches.EVERCOLD_PATCH && patches.patchOf(pullAt(BEFORE)) === '7.5');
  const pressed = (className, ...ids) => ({ className, casts: ids.map((abilityId) => ({ abilityId })) });
  const modeAt = (t, player) => kit.kitModeOf(pullAt(t), player);
  const HEAVY_SWING = 31, EVOLVED_WAR = 45309, EVOLVED_PLD = 43481, RAMPART_CAST = 7531;
  check('modes before Evercold and of the new jobs', modeAt(BEFORE, pressed('Warrior', EVOLVED_WAR)) === 'reborn' && modeAt(AFTER, pressed('Bastion')) === 'evolved');
  check('modes from casts', modeAt(AFTER, pressed('Warrior', RAMPART_CAST, HEAVY_SWING)) === 'reborn' && modeAt(AFTER, pressed('Warrior', RAMPART_CAST, EVOLVED_WAR)) === 'evolved');
  check('undecided casts stay unknown', [pressed('Warrior'), pressed('Warrior', RAMPART_CAST), pressed('Warrior', HEAVY_SWING, EVOLVED_WAR),
    pressed('Warrior', EVOLVED_PLD), pressed('White Mage', 125), pressed('SomeFutureJob', HEAVY_SWING)].every((p) => modeAt(AFTER, p) === 'unknown'));
  const classicIds = new Set(Object.values(xiva.XIVA_ACTIONS).map((a) => a.id)), seen = new Map(), badIds = [];
  for (const [job, ids] of modes.MODE_IDS) {
    if (ids.reborn.size < 10 || ids.evolved.size < 9) badIds.push(`${job} has too few`);
    for (const id of ids.evolved) {
      if (classicIds.has(id) || !(id >= 43000)) badIds.push(`${job} ${id} is classic`);
      if (seen.has(id)) badIds.push(`${id} is ${seen.get(id)}'s and ${job}'s`);
      seen.set(id, job);
    }
  }
  const twoModes = Object.keys(JOB_CHECKS);
  check(`mode ids: ${modes.MODE_IDS.size} jobs, ${seen.size} Evolved ids, none shared or classic`, modes.MODE_IDS.size === 21 && twoModes.every((j) => modes.MODE_IDS.has(j)) && badIds.length === 0, badIds.join(', '));
  check('no raise decides a mode', kit.JOB_KITS.every((k) => k.raises.every((r) => !modes.MODE_IDS.get(k.job)?.reborn.has(r.actionId))));
  check('no job is supported after Evercold yet', Object.values(jobs.FF_JOB_BY_NAME).every((j) => [[], [HEAVY_SWING], [EVOLVED_WAR]].every((ids) =>
    ['damage', 'mitigation'].every((area) => kit.unsupportedKit(pullAt(AFTER), pressed(j.name, ...ids), area)))));
  check('the note names the mode', kit.unsupportedNote([{ ...pullAt(AFTER), players: [pressed('Warrior', HEAVY_SWING), pressed('Paladin', EVOLVED_PLD), pressed('Monk')] }], 'damage')
    ?.includes('Warrior (Reborn), Paladin (Evolved), Monk.'));
  check('WoW players are never gated', kit.unsupportedKit({ game: 'wow', players: [] }, { className: 'Fire Mage' }, 'damage') === undefined);
  const zephyr = jobs.getFFJobByName('Zephyr'), bastion = jobs.getFFJobByName('Bastion'), other = jobs.getFFJobByName('SomeFutureJob');
  check('new jobs in the job table', bastion.role === 'Tank' && zephyr.role === 'DPS' && zephyr.rangeType === 'Ranged' && other.role === 'DPS');
  check('no invented numeric ids', !Object.values(jobs.FF_JOB_BY_ID).some((j) => ['Bastion', 'Zephyr'].includes(j.name)));

  // Early access, 2027-02-19.
  const EVE = Date.UTC(2027, 1, 18, 23), EARLY = Date.UTC(2027, 1, 19, 12);
  check('8.0 starts with early access', patches.patchOf(pullAt(EVE)) === '7.5' && patches.patchOf(pullAt(EARLY)) === '8.0');
  const named = (name, t) => ({ ...pullAt(t), name });
  check('level-100 fights sync to 100 once the cap rises', ['Futures Rewritten', 'Dancing Mad', 'Lindwurm II', 'Enuo'].every((n) =>
    patches.levelOf(named(n, EVE)) === undefined && patches.levelOf(named(n, EARLY)) === 100)
    && [EVE, EARLY].every((t) => patches.levelOf(named('The Omega Protocol', t)) === 90) && patches.levelOf(named('Some New Boss', EARLY)) === undefined);
  check('level-100 stat formulas only at level 100', patches.atRulesLevel(named('Dancing Mad', EVE)) && patches.atRulesLevel(named('Dancing Mad', EARLY))
    && !patches.atRulesLevel(named('Some New Boss', EARLY)) && !patches.atRulesLevel(named('The Omega Protocol', EVE)));
  const NEW_STATUS = 1009999, RAMPART = 1001191, NO_MERCY = xiva.XIVA_STATUSES.NO_MERCY.id;
  const streamed = (id, t) => buffs.isStreamedPlayerBuff(id, t);
  check('unlisted buffs are fetched from 8.0 on, mitigation never', !streamed(NEW_STATUS, EVE) && streamed(NEW_STATUS, EARLY)
    && [EVE, EARLY].every((t) => !streamed(RAMPART, t) && streamed(NO_MERCY, t)) && streamed(NO_MERCY, undefined));
  check('the buff filter follows the date', buffs.playerBuffFilter(EVE).startsWith('ability.id in (') && buffs.playerBuffFilter(EARLY).startsWith('ability.id not in ('));
}

const JOB_KINDS = new Set(['death', 'penalty']);

/** Everything the analyses say about one pull, split into advice per player and log facts. */
function run(pull, dmgGame, dmg) {
  const damage = dmg.analyzePullDamage(pull, dmgGame);
  const hits = an.analyzePullMitigation(pull, G);
  const window = [1, 2, 3].map((i) => {
    const p = { ...pull, id: 9000 + i, pullNumber: i };
    return { pull: p, pullId: p.id, pullNumber: i, durationMs: p.fightDuration, hits, tanking: tk.analyzePullTanking(p, hits, G) };
  });
  const plan = pl.buildMitigationPlan(window, window.map((w) => w.hits), G);
  const tplan = tp.buildTankingPlan(window, G);
  const find = fi.buildAnalysisFindings(window, plan, G);
  const add = (map, player, what) => map.set(player, [...(map.get(player) ?? []), what]);
  const advice = new Map();
  for (const p of damage.players) {
    for (const f of p.findings) if (!JOB_KINDS.has(f.kind)) add(advice, p.player, `damage ${f.kind}`);
    if (p.timeline.gauges?.length) add(advice, p.player, 'gauge');
    if (p.pace) add(advice, p.player, 'pace');
  }
  for (const h of hits) {
    for (const p of h.players) if (p.state !== 'used') add(advice, p.player, `mitigation ${p.state}`);
    for (const o of nt.addOptions(h, G)) add(advice, o.player, 'add option');
    for (const key of h.droppable.keys) for (const c of h.active.find((a) => a.key === key).casters) add(advice, c, 'droppable');
  }
  for (const g of [...plan.groups, ...tplan.groups]) for (const c of g.changes) add(advice, c.player, `plan ${c.kind}`);
  for (const u of find.unused) add(advice, u.player, 'unused');
  for (const t of find.timing) for (const p of t.kind === 'late' ? [t.player] : t.cooldowns.map((c) => c.player)) add(advice, p, t.kind);
  for (const u of window[0].tanking.unused) add(advice, u.player, 'short cooldown');
  return {
    advice,
    facts: {
      dealt: damage.players.map((p) => [p.player, p.damage]).sort(),
      deaths: damage.players.flatMap((p) => p.findings.filter((f) => f.kind === 'death').map((f) => [p.player, f.startMs])).sort(),
      hits: hits.map((h) => [h.id, h.margin, h.active.map((a) => a.key).sort(), h.verdict]),
      busters: window[0].tanking.busters.length,
    },
    presses: new Map(damage.players.map((p) => [p.player, p.timeline.gcds.length])),
  };
}

async function realPull() {
  const { pulls, game, mod } = await loadPulls(CODE);
  const base = { ...pulls.find((p) => p.name === 'Vamp Fatale' && p.result === 'Kill'), reportStartedAt: BEFORE };
  const swapped = new Set();
  const players = base.players.map((p) => {
    const job = NEW_JOBS[p.role];
    if (!job || [...swapped].some((n) => base.players.find((x) => x.name === n).role === p.role)) return p;
    swapped.add(p.name);
    return { ...p, className: job, specName: job };
  });
  const mixed = { ...base, players };
  const late = { ...base, reportStartedAt: AFTER };

  const today = run(base, game, mod), withNew = run(mixed, game, mod), evercold = run(late, game, mod);
  const n = (r, who) => who.reduce((s, name) => s + (r.advice.get(name)?.length ?? 0), 0);
  const all = base.players.map((p) => p.name);
  const kept = all.filter((name) => !swapped.has(name));
  const what = (r, who) => [...new Set(who.flatMap((name) => r.advice.get(name) ?? []))].join(', ');
  const lateModes = late.players.map((p) => kit.kitModeOf(late, p));
  check('the kill dated after Evercold reads as Reborn for everyone', lateModes.every((m) => m === 'reborn'), lateModes.join(' '));
  const at100 = mod.analyzePullDamage(base, { ...game, levelOf: () => 100 });
  check('synced to 100 reads the same as at the cap', same({ ...at100, level: undefined }, { ...mod.analyzePullDamage(base, game), level: undefined }));
  check('today: every player gets advice', all.every((name) => n(today, [name]) > 0));
  check('Bastion, Zephyr and an unknown job get none', n(withNew, [...swapped]) === 0, what(withNew, [...swapped]));
  check('their teammates still do', kept.every((name) => n(withNew, [name]) > 0));
  check('after Evercold nobody does', n(evercold, all) === 0, what(evercold, all));
  check('damage, deaths, hits and busters are the same after Evercold', same(evercold.facts, today.facts));
  check('damage and deaths are the same with new jobs', same(withNew.facts.dealt, today.facts.dealt) && same(withNew.facts.deaths, today.facts.deaths));
  check('their presses still show', [...swapped].every((name) => withNew.presses.get(name) > 0) && all.every((name) => evercold.presses.get(name) > 0));
  check('the dialogs have a note', !!kit.unsupportedNote([mixed], 'damage') && !!kit.unsupportedNote([late], 'mitigation') && kit.unsupportedNote([base], 'damage') === undefined);

  const slots = (p) => roles.detectFFRoles(p.players).map((r) => [r.slot, r.player?.name]);
  const tanksOf = (p) => slots(p).filter(([s]) => s === 'MT' || s === 'OT').map(([, name]) => name).sort();
  check('every player still has a slot', slots(mixed).every(([, name]) => name) && new Set(slots(mixed).map(([, name]) => name)).size === 8);
  check('Bastion keeps a tank slot', same(tanksOf(mixed), tanksOf(base)));

  // Mechanic detection runs inside the import, so the report is imported
  // again: with the three players' FFLogs subType changed, then dated later.
  const payload = await requireTsFromRoot('lib/sample-report-store.ts').loadSampleReport('ffl', CODE);
  const abilities = lt.buildFFLAbilityMap(payload.report.masterData.abilities);
  const raw = payload.fightDataList.filter((d) => d.fight.id === base.fightId);
  const subType = new Map(players.filter((p) => swapped.has(p.name)).map((p) => [p.actorId, p.className]));
  const renamed = raw.map((d) => ({ ...d, actors: d.actors.map((a) => (subType.has(a.id) ? { ...a, subType: subType.get(a.id) } : a)) }));
  const imported = (list, t) => lt.transformFFReportToPulls(list, abilities, CODE, t)[0];
  const errors = (p) => p.errors.map((e) => `${e.ruleId} ${e.timestamp} ${e.player ?? ''}`).sort();
  const asLogged = imported(raw, BEFORE), withJobs = imported(renamed, BEFORE), after = imported(raw, AFTER);
  check('the import gives the new jobs their name and role', same([...subType.values()].sort(), withJobs.players.filter((p) => subType.has(p.actorId)).map((p) => p.className).sort()));
  check('mechanic errors are the same after Evercold', asLogged.errors.length > 0 && same(errors(after), errors(asLogged)), `${asLogged.errors.length} errors`);
  check('mechanic detection runs with new jobs', withJobs.errors.length > 0, `${withJobs.errors.length} errors`);
}

(async () => {
  registry();
  gate();
  await realPull();
  console.log(failed ? `FAIL: ${failed} checks` : 'PASS');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
