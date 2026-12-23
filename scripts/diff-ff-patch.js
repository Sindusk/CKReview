#!/usr/bin/env node
// scripts/diff-ff-patch.js
//
// What a patch changed in the FFXIV skills and statuses this app uses: name,
// recast, cast time, charges, level, MP cost, range, and the tooltip lines
// that differ (potencies, durations and mitigation are only in those).
// Built for Evercold (7.58x1 against 8.0), works for any two 7.0+ versions.
//
// Compared ids:
//   - every action and status in lib/damage/ffxiv/xiva-data.ts and the
//     mitigation catalog (lib/mitigation/ffxiv-catalog.ts), items left out;
//   - every status id (1,000,000+) written in the source folders below, which
//     includes the bosses' debuffs.
// Boss ACTION ids are not compared: nothing tells them from other numbers.
//
// Each change names the hand-written files that use it, by xiva-data key or
// by id, since those are what has to be edited. "data only" means just the
// generated xiva-data.ts has it. Tooltip-only changes to data-only entries
// are counted, not printed (--all prints them).
//
// Every job's traits are compared too: an action's row holds its base recast
// and charges, and traits cut or raise them (Troubadour 120s, 90s by trait).
// So our cooldown differing from the row isn't an error by itself.
//
// It ends with the player actions the newer version has and the older
// doesn't, by job (Evolved kits, new jobs). A skill that existed under a
// blank name counts as new.
//
// XIVAPI v2 is public and read-only. Its text is untrusted: it's only printed.
//
// Usage:
//   node scripts/diff-ff-patch.js                 the last 7.x against the latest
//   node scripts/diff-ff-patch.js 7.4 7.5         any two versions (--versions lists them)
//   --job WAR    one job (xiva-data's code; the new-action list follows it too)
//   --all        also the tooltip-only changes nothing hand-written uses

const fs = require('fs');
const path = require('path');
const { requireTsFromRoot, ROOT } = require('./lib/require-ts');

const API = 'https://v2.xivapi.com/api/';
const STATUS_OFFSET = 1_000_000;
const SOURCES = ['lib/damage/ffxiv', 'lib/mitigation', 'lib/mechanics/ffxiv', 'lib/replay', 'lib/ffxiv-kit.ts'];
const GENERATED = /(xiva-data|action-levels)(-8)?\.ts$/;

const ACTION_FIELDS = {
  Name: 'name', Recast100ms: 'recast', Cast100ms: 'cast', MaxCharges: 'charges', ClassJobLevel: 'level',
  PrimaryCostType: 'cost type', PrimaryCostValue: 'cost', Range: 'range', EffectRange: 'radius',
  'ActionCategory.Name': 'type', 'ClassJobCategory.Name': 'jobs', IsPlayerAction: 'player action',
};
const STATUS_FIELDS = { Name: 'name', MaxStacks: 'max stacks', StatusCategory: 'category' };

async function api(url, tries = 3) {
  const res = await fetch(API + url);
  if (res.ok) return res.json();
  if (res.status === 404) return null;
  if ((res.status === 429 || res.status >= 500) && tries > 1) {
    await new Promise((r) => setTimeout(r, 2000));
    return api(url, tries - 1);
  }
  throw new Error(`XIVAPI ${res.status} for ${url.slice(0, 120)}: ${(await res.text()).slice(0, 200)}`);
}

/** Rows by id. One absent row fails the whole request, so it's halved until found. */
async function rows(sheet, ids, query) {
  const out = new Map();
  const get = async (list) => {
    const body = await api(`sheet/${sheet}?${query}&rows=${list.join(',')}`);
    if (body) for (const r of body.rows) out.set(r.row_id, r);
    else if (list.length > 1) {
      const mid = list.length >> 1;
      await get(list.slice(0, mid));
      await get(list.slice(mid));
    }
  };
  const chunks = [];
  for (let i = 0; i < ids.length; i += 100) chunks.push(ids.slice(i, i + 100));
  await Promise.all([0, 1, 2, 3].map(async (n) => { for (let i = n; i < chunks.length; i += 4) await get(chunks[i]); }));
  return out;
}

async function playerActions(version) {
  const out = new Map();
  // A cursor remembers the query, not the fields or the version.
  const page1 = { fields: 'Name,ClassJob.Abbreviation,ClassJobCategory.Name,ClassJobLevel,Recast100ms', version, limit: '500' };
  let body = await api(`search?${new URLSearchParams({ sheets: 'Action', query: '+IsPlayerAction=true +IsPvP=false +ClassJobLevel>=1', ...page1 })}`);
  for (let page = 0; body && page < 40; page++) {
    for (const r of body.results) out.set(r.row_id, r.fields);
    if (!body.next) return out;
    body = await api(`search?${new URLSearchParams({ cursor: body.next, ...page1 })}`);
  }
  throw new Error(`The player-action search for ${version} didn't finish.`);
}

function sourceFiles() {
  const walk = (p) => (fs.statSync(p).isDirectory() ? fs.readdirSync(p).flatMap((f) => walk(path.join(p, f))) : [p]);
  return SOURCES.flatMap((s) => walk(path.join(ROOT, s))).filter((f) => /\.tsx?$/.test(f) && !GENERATED.test(f))
    .map((f) => ({ name: path.basename(f), words: new Set(fs.readFileSync(f, 'utf8').replace(/(\d)_(?=\d)/g, '$1').match(/[A-Za-z0-9_]+/g)) }));
}

async function traits(version) {
  const out = new Map();
  for (let after = 0; ;) {
    const body = await api(`sheet/Trait?version=${version}&fields=Name,Level,ClassJob.Abbreviation,ClassJobCategory.Name&transient=Description&limit=400&after=${after}`);
    for (const r of body?.rows ?? []) out.set(r.row_id, r);
    if (!body || body.rows.length < 400) return out;
    after = body.rows[body.rows.length - 1].row_id;
  }
}

const jobOf = (f) => f?.ClassJob?.fields?.Abbreviation || f?.ClassJobCategory?.fields?.Name || '?';

function printTraits(t0, t1, job) {
  const lines = [];
  for (const id of [...new Set([...t0.keys(), ...t1.keys()])].sort((a, b) => a - b)) {
    const a = t0.get(id), b = t1.get(id), had = a?.fields.Name, has = b?.fields.Name;
    // A trait taken from its job keeps its row, with no job and level 0.
    const code = [b, a].map((r) => jobOf(r?.fields)).find((c) => c !== '?') ?? '?';
    if ((!had && !has) || (job && code !== job)) continue;
    const text = textDiff(had ? a.transient?.Description : '', has ? b.transient?.Description : '');
    const values = !has ? ['REMOVED'] : !had ? [`NEW (level ${b.fields.Level})`]
      : ['Name', 'Level'].filter((k) => a.fields[k] !== b.fields[k]).map((k) => `${k.toLowerCase()} ${a.fields[k]} -> ${b.fields[k]}`);
    if (values.length || text.length) lines.push([code, `${code} trait ${id} ${oneLine(has || had)}${values.length ? `: ${values.map(oneLine).join(', ')}` : ''}`, ...(has ? text : []).map((l) => `    ${l}`)]);
  }
  console.log(`\n== Traits changed: ${lines.length}`);
  for (const [, ...l] of lines.sort((x, y) => x[0].localeCompare(y[0]))) console.log(l.join('\n'));
}

/** Everything compared: id -> { id, status, job, keys, uses }. */
function usedIds() {
  const { XIVA_ACTIONS, XIVA_STATUSES } = requireTsFromRoot('lib/damage/ffxiv/xiva-data.ts');
  const { FFXIV_MITIGATION_CATALOG } = requireTsFromRoot('lib/mitigation/ffxiv-catalog.ts');
  const files = sourceFiles();
  const used = new Map();
  const add = (id, job, key) => {
    const e = used.get(id) ?? { id, status: id >= STATUS_OFFSET, job, keys: [], uses: [] };
    if (key) e.keys.push(key);
    used.set(id, e);
  };
  for (const [key, a] of Object.entries(XIVA_ACTIONS)) if (a.job !== 'ITEMS' && a.job !== 'ENEMY' && a.id < 100_000) add(a.id, a.job, key);
  for (const [key, s] of Object.entries(XIVA_STATUSES)) add(s.id, s.job, key);
  for (const c of FFXIV_MITIGATION_CATALOG) for (const id of [...c.actionIds, ...c.statuses.map((s) => s.id)]) add(id, 'MITIGATION');
  for (const f of files) for (const w of f.words) if (/^100\d{4}$/.test(w)) add(Number(w), 'MODULES');
  for (const e of used.values()) {
    // Ids under 1000 are also ordinary numbers in the code: only their key counts.
    const words = [...e.keys, ...(e.id >= 1000 ? [String(e.id)] : [])];
    e.uses = files.filter((f) => words.some((w) => f.words.has(w))).map((f) => f.name);
  }
  return used;
}

const at = (fields, key) => key.split('.').reduce((v, k, i, all) => (i < all.length - 1 ? v?.[k]?.fields : v?.[k]), fields);
const show = (label, v) => (v === undefined || v === '' ? '(none)' : label === 'recast' || label === 'cast' ? `${v / 10}s` : String(v));
const oneLine = (s) => String(s).replace(/[\r\n]+/g, ' ');

/** Tooltip lines only one side has, the other side's order kept. */
function textDiff(a, b) {
  const lines = (s) => (s ?? '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const A = lines(a), B = lines(b);
  return [...A.filter((l) => !B.includes(l)).map((l) => `- ${l}`), ...B.filter((l) => !A.includes(l)).map((l) => `+ ${l}`)];
}

function compare(entry, before, after) {
  // "_rsv_…": a current raid's text, hidden in the game data until a later patch.
  const hidden = (r) => r?.fields.Name?.startsWith('_rsv_');
  const name = (r) => (hidden(r) ? '' : r?.fields.Name || '');
  if (hidden(after) || (!name(before) && !name(after))) return null;
  if (!name(after)) return { gone: true, values: [], text: [] };
  if (!name(before)) return { added: true, values: [], text: [] };
  const fields = entry.status ? STATUS_FIELDS : ACTION_FIELDS;
  const values = Object.entries(fields).flatMap(([key, label]) => {
    const x = at(before.fields, key), y = at(after.fields, key);
    return x === y ? [] : [`${label} ${show(label, x)} -> ${show(label, y)}`];
  });
  const text = (r) => (entry.status ? r.fields.Description : r.transient?.Description);
  const diff = textDiff(text(before), text(after));
  return values.length || diff.length ? { values, text: diff } : null;
}

async function main() {
  const args = process.argv.slice(2);
  const versions = (await api('version')).versions.map((v) => v.names);
  const names = versions.flat();
  if (args.includes('--versions')) { console.log(names.join(' ')); return; }
  const jobAt = args.indexOf('--job');
  const job = jobAt >= 0 ? args[jobAt + 1]?.toUpperCase() : undefined;
  if (jobAt >= 0 && !job) throw new Error('--job needs a job code, like WAR.');
  const [from = names.filter((n) => /^7\.[\dx]+$/.test(n)).pop(), to = 'latest'] = args.filter((a, i) => !a.startsWith('--') && (jobAt < 0 || i !== jobAt + 1));
  for (const v of [from, to]) if (v !== 'latest' && !names.includes(v)) throw new Error(`XIVAPI has no version ${v}. --versions lists them.`);

  const used = [...usedIds().values()].filter((e) => !job || e.job === job).sort((a, b) => a.id - b.id);
  const actions = used.filter((e) => !e.status).map((e) => e.id);
  const statuses = used.filter((e) => e.status).map((e) => e.id - STATUS_OFFSET);
  const q = (v, f, extra = '') => `version=${v}&fields=${Object.keys(f).join(',')}${extra}`;
  const [a0, a1, s0, s1, p0, p1, t0, t1] = await Promise.all([
    ...[from, to].map((v) => rows('Action', actions, q(v, ACTION_FIELDS, '&transient=Description'))),
    ...[from, to].map((v) => rows('Status', statuses, q(v, { ...STATUS_FIELDS, Description: 1 }))),
    playerActions(from), playerActions(to), traits(from), traits(to),
  ]);
  // A version whose data didn't load would read as "everything was removed".
  for (const [m, want, what] of [[a0, actions, from], [a1, actions, to], [s0, statuses, from], [s1, statuses, to]]) {
    if (want.length && m.size < want.length / 2) throw new Error(`Only ${m.size} of ${want.length} rows came back for ${what}: not comparing.`);
  }

  const changes = used.flatMap((e) => {
    const row = e.status ? e.id - STATUS_OFFSET : e.id;
    const [before, after] = (e.status ? [s0, s1] : [a0, a1]).map((m) => m.get(row));
    const c = compare(e, before, after);
    return c ? [{ ...e, ...c, name: (c.gone ? before : after).fields.Name }] : [];
  });
  const quiet = (c) => !args.includes('--all') && !c.uses.length && !c.values.length && !c.gone && !c.added;
  const hidden = changes.filter(quiet).length;
  console.log(`${from} -> ${to}${job ? ` (${job})` : ''}: ${actions.length} actions and ${statuses.length} statuses compared, ${changes.length} changed`);

  const groups = new Map();
  for (const c of changes.filter((x) => !quiet(x))) groups.set(c.job, [...(groups.get(c.job) ?? []), c]);
  for (const [group, list] of [...groups].sort(([x], [y]) => x.localeCompare(y))) {
    console.log(`\n== ${group} (${list.length})`);
    for (const c of list) {
      const what = [c.gone && 'REMOVED', c.added && 'now has a name', ...c.values].filter(Boolean).map(oneLine).join(', ');
      console.log(`${c.status ? 'status' : 'action'} ${c.id} ${oneLine(c.name)}${what ? `: ${what}` : ''}  [${c.uses.join(', ') || 'data only'}]`);
      for (const l of c.text) console.log(`    ${l}`);
    }
  }
  if (hidden) console.log(`\n${hidden} more changed only their tooltip and no hand-written file uses them (--all prints them).`);

  printTraits(t0, t1, job);

  const fresh = new Map();
  for (const [id, f] of p1) {
    if (p0.get(id)?.Name) continue;
    const code = jobOf(f);
    if (!job || code === job) fresh.set(code, [...(fresh.get(code) ?? []), `${id} ${oneLine(f.Name || '(no name)')} (level ${f.ClassJobLevel}, ${f.Recast100ms / 10}s)`]);
  }
  const lost = [...p0].filter(([id, f]) => f.Name && !p1.get(id)?.Name && (!job || jobOf(f) === job));
  console.log(`\n== New player actions: ${[...fresh.values()].flat().length} (${p0.size} before, ${p1.size} now)`);
  for (const [code, list] of [...fresh].sort(([x], [y]) => x.localeCompare(y))) console.log(`${code}: ${list.join('; ')}`);
  if (lost.length) console.log(`No longer player actions: ${lost.map(([id, f]) => `${id} ${oneLine(f.Name)}`).join('; ')}`);
}

main().catch((e) => { console.error(e.message); process.exitCode = 1; });
