#!/usr/bin/env node
// scripts/fetch-ff-report.js
//
// FFLogs mirror of scripts/fetch-wow-report.js — see that file's header
// for the full rationale (bypasses the browser console/clipboard, reuses
// lib/ffl-client.ts unchanged, slims events via scripts/lib/slim-report.js
// before writing). One-time auth setup: scripts/lib/node-log-auth.js.
//
// Usage:
//   node scripts/fetch-ff-report.js <reportCode|reportUrl> [options]
//
// <reportCode|reportUrl> accepts either the bare code or a full FFLogs
// report URL (e.g. https://www.fflogs.com/reports/AbCd1234EfGh5678) — the
// code is extracted automatically.
//
// Options:
//   --out <dir>      Output directory (default: sampledata/ff/<reportCode>)
//   --fight <id>     Restrict to this FFLogs fight id — repeatable
//   --boss <name>    Restrict to fights whose name contains this (case-insensitive)
//   --boss-exact <name> Only fights named exactly this (case-insensitive), e.g.
//                    "Lindwurm" without "Lindwurm II"
//   --creds <path>   Credentials file (default: .credentials/ffl-token.json)
//   --min-minutes <n>  Only fights lasting at least n minutes (late-phase work)
//   --min-phase <n>    Only fights that reached phase n (FFLogs lastPhase), e.g.
//                      --min-phase 4 skips Omega pulls that wiped before P4
//   --from-minutes <n> Start the bulky event streams n minutes into each fight.
//                      deaths/combatantInfo stay whole, so offsets still hold.
//                      Saves API points when only a late phase matters.
//   --to-minutes <n>   Stop the bulky streams n minutes into each fight (deaths
//                      still run to the end). With --from-minutes it fetches one
//                      middle phase (FRU P2: --from-minutes 2.4 --to-minutes 7.75).
//   --meta-only      Write meta.json, print the title and the fights by name,
//                    fetch no pulls: one cheap call to identify the boss first
//   --refetch        Download again the pulls whose file already exists. Pulls
//                    not on disk are skipped; name them with --fight to add them.
//
// Kills are downloaded first, pulls already on disk are skipped, and a rate
// limit is waited out rather than ending the run — see scripts/lib/fetch-plan.js.
//
// Example:
//   node scripts/fetch-ff-report.js AbCd1234EfGh5678 --boss "Kefka"

const fs = require('fs');
const path = require('path');
const { requireTsFromRoot, ROOT } = require('./lib/require-ts');
const { createNodeLogAuth } = require('./lib/node-log-auth');
const { slimFflReport } = require('./lib/slim-report');
const { killsFirst, withRateLimitWait, writeAtomic, printReportOverview } = require('./lib/fetch-plan');

function parseArgs(argv) {
  const args = { fights: [], out: null, boss: null, bossExact: null, creds: null, minMinutes: 0, minPhase: 0, fromMinutes: 0, toMinutes: 0, refetch: false, metaOnly: false };
  let reportCode = null;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out') args.out = argv[++i];
    else if (a === '--fight') args.fights.push(Number(argv[++i]));
    else if (a === '--boss') args.boss = argv[++i];
    else if (a === '--boss-exact') args.bossExact = argv[++i];
    else if (a === '--creds') args.creds = argv[++i];
    else if (a === '--min-minutes') args.minMinutes = Number(argv[++i]);
    else if (a === '--min-phase') args.minPhase = Number(argv[++i]);
    else if (a === '--from-minutes') args.fromMinutes = Number(argv[++i]);
    else if (a === '--to-minutes') args.toMinutes = Number(argv[++i]);
    else if (a === '--refetch') args.refetch = true;
    else if (a === '--meta-only') args.metaOnly = true;
    else if (!reportCode) reportCode = a;
    else throw new Error(`Unrecognized argument: ${a}`);
  }
  if (!reportCode) {
    throw new Error(
      'Usage: node scripts/fetch-ff-report.js <reportCode> [--out dir] [--fight id]... [--boss name] [--boss-exact name] [--creds path] ' +
      '[--min-minutes n] [--min-phase n] [--from-minutes n] [--to-minutes n] [--refetch] [--meta-only]'
    );
  }
  return { reportCode: extractReportCode(reportCode), ...args };
}

function sanitizeForFilename(name) {
  return name.replace(/[<>:"/\\|?*]/g, '').trim();
}

function extractReportCode(input) {
  const match = input.match(/(?:fflogs\.com\/reports\/)?([a-zA-Z0-9]{16,})/);
  return match ? match[1] : input;
}

async function main() {
  const { reportCode, out, fights, boss, bossExact, creds, minMinutes, minPhase, fromMinutes, toMinutes, refetch, metaOnly } = parseArgs(process.argv.slice(2));
  const outDir    = out   ? path.resolve(out)   : path.join(ROOT, 'sampledata', 'ff', reportCode);
  const credsPath = creds ? path.resolve(creds) : path.join(ROOT, '.credentials', 'ffl-token.json');

  const nodeAuth = createNodeLogAuth({
    providerLabel: 'FFLogs',
    clientId:      'a225e605-1025-4b97-ad2f-b71347ca2e64', // must match lib/log-auth.ts's FFLogs clientId
    tokenUrl:      'https://www.fflogs.com/oauth/token',
    credsPath,
  });

  const fflClient = requireTsFromRoot('lib/ffl-client.ts', {
    './log-auth': {
      getFFAccessToken:     nodeAuth.getAccessToken,
      refreshFFAccessToken: nodeAuth.forceRefreshAccessToken,
      ffLogout:             () => {},
    },
  });

  fs.mkdirSync(outDir, { recursive: true });

  console.log(`Fetching report ${reportCode}...`);
  const report = await withRateLimitWait(() => fflClient.fetchFFReport(reportCode), 'the report');

  fs.writeFileSync(
    path.join(outDir, 'meta.json'),
    JSON.stringify({ code: report.code, title: report.title, startTime: report.startTime, fights: report.fights, masterData: report.masterData }, null, 2)
  );
  console.log(`  wrote meta.json (${report.fights.length} fights, ${report.masterData.actors.length} actors)`);
  if (metaOnly) { printReportOverview(report); return; }

  let targetFights = killsFirst(report.fights.filter((f) => f.endTime > f.startTime));
  if (fights.length > 0) targetFights = targetFights.filter((f) => fights.includes(f.id));
  if (boss) targetFights = targetFights.filter((f) => (f.name ?? '').toLowerCase().includes(boss.toLowerCase()));
  if (bossExact) targetFights = targetFights.filter((f) => (f.name ?? '').toLowerCase() === bossExact.toLowerCase());
  if (minMinutes > 0) targetFights = targetFights.filter((f) => f.endTime - f.startTime >= minMinutes * 60000);
  if (minPhase > 0) targetFights = targetFights.filter((f) => (f.lastPhase ?? 0) >= minPhase);

  if (targetFights.length === 0) {
    console.log('No matching fights — nothing to fetch.');
    return;
  }

  const labels = fflClient.buildFFFightLogLabels(report.fights);

  for (const fight of targetFights) {
    const label = labels.get(fight.id) ?? `${fight.name ?? 'Unknown Fight'} (fight ${fight.id})`;
    const pullNumberMatch = label.match(/Pull (\d+)$/);
    const pullSuffix = pullNumberMatch ? `Pull${pullNumberMatch[1]}` : `Fight${fight.id}`;
    const fileName = `${sanitizeForFilename(fight.name ?? 'UnknownFight')}_${pullSuffix}.json`;
    const filePath = path.join(outDir, fileName);
    if (!refetch && fs.existsSync(filePath)) {
      console.log(`Skipping ${label}${fight.kill ? ' (kill)' : ''}: ${fileName} already exists`);
      continue;
    }
    if (refetch && !fs.existsSync(filePath) && !fights.includes(fight.id)) continue; // --refetch: only pulls already on disk
    process.stdout.write(`Fetching ${label}${fight.kill ? ' (kill)' : ''}... `);

    const { data, interrupts } = await withRateLimitWait(async () => {
      const d = await fflClient.fetchFFightData(reportCode, fight, report.masterData.actors, report.startTime, label, true /* skipConsoleDump */,
        fromMinutes > 0 ? fight.startTime + fromMinutes * 60000 : undefined,
        toMinutes > 0 ? fight.startTime + toMinutes * 60000 : undefined);
      // FFLogs "Interrupts" tab — see lib/ffl-client.ts's fetchFFInterruptsTable
      // header comment (pure aggregate, not per-kick detail). Not run through
      // slimFflReport (unknown key, already small/aggregate).
      return { data: d, interrupts: fromMinutes > 0 || toMinutes > 0 ? null : await fflClient.fetchFFInterruptsTable(reportCode, fight) };
    }, label);

    const slim = slimFflReport({
      deaths:        { data: data.deathEvents },
      combatantInfo: { data: data.combatantInfos },
      casts:         { data: data.castEvents },
      damageDone:    { data: data.damageDoneEvents },
      damageTaken:   { data: data.damageTakenEvents },
      healing:       { data: data.healingEvents },
      debuffs:       { data: data.debuffEvents },
      enemyCasts:    { data: data.enemyCastEvents },
      enemyBuffs:    { data: data.enemyBuffEvents },
      enemyDamageTaken: { data: data.enemyDamageTakenEvents },
      enemyDebuffs:  { data: data.enemyDebuffEvents },
      headMarkers:   { data: data.headMarkerEvents },
      playerBuffs:   { data: data.playerBuffEvents },
    });

    writeAtomic(filePath, JSON.stringify({
      query:     null,
      variables: { code: reportCode, fightIDs: [fight.id] },
      json:      { data: { reportData: { report: { ...slim, interrupts } } } },
    }));

    const sizeMb = (fs.statSync(filePath).size / 1e6).toFixed(1);
    console.log(`wrote ${fileName} (${sizeMb}MB)`);
  }

  console.log('Done.');
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
