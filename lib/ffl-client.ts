// lib/ffl-client.ts
//
// Thin GraphQL client for the FFLogs v2 API.
// All queries are typed end-to-end; raw FFLogs shapes live here and
// log-transforms.ts converts them into app-internal Pull / DeathEvent types.
//
// FFLogs GraphQL API mirrors WarcraftLogs API structure closely — the same
// pagination pattern (nextPageTimestamp) and hostilityType argument apply.

import { getFFAccessToken, refreshFFAccessToken, ffLogout } from "./log-auth";
import {
  RateLimitTracker,
  buildRateLimitErrorMessage,
  backoffDelayMs,
  sleep,
  formatWaitTime,
  SHORT_RETRY_CEILING_SECONDS,
  MAX_RETRY_AFTER_SECONDS,
  type RateLimitStatus,
} from "./rate-limit";
import { attachEncounterPhases, type EncounterPhase, type ReportEncounterPhases } from "./pull-phases";
import { playerBuffFilter } from "./damage/ffxiv/buff-stream";
import { REPLAY_EVENT_FILTER, buildReplayData, type ReplayData, type ReplayMap, type ReplayRawEvent } from "./replay/ffxiv-replay";

const GQL_ENDPOINT = "https://www.fflogs.com/api/v2/user";

// ─── Rate limit tracking ────────────────────────────────────────────────────
//
// See lib/rate-limit.ts for the full explanation of why there are two
// different kinds of 429 here (Cloudflare request-rate limiting vs the
// GraphQL API's own hourly points quota) and why they need different
// handling. This tracker remembers the most recent successful response's
// rateLimitData so a persisted 429 can report an accurate reset estimate
// instead of just "try again later".

const rateLimitTracker = new RateLimitTracker();

/** Best-known current FFLogs rate-limit status, or null if never observed. */
export function getFFLRateLimitStatus(): RateLimitStatus | null {
  return rateLimitTracker.status();
}

/** Measure one import's points (lib/rate-limit.ts beginMeasure / endMeasure). */
export function beginFFLImportMeasure(): void { rateLimitTracker.beginMeasure(); }
export function endFFLImportMeasure(): number | null { return rateLimitTracker.endMeasure(); }

/** True if the last-observed hourly points quota is exhausted. */
export function isFFLQuotaExhausted(): boolean {
  return rateLimitTracker.isQuotaExhausted();
}

// ─── Generic GraphQL runner ───────────────────────────────────────────────────

const MAX_RETRIES = 5;

// `logLabel` tags the raw-response console dump below so individual
// requests are identifiable when scraping sample data from the console —
// e.g. "Kefka's Return Pull 4". Pass `false` to suppress the dump entirely
// (used for fetchFFightData's per-page requests, which get ONE merged
// dump at the end instead — see fetchFFightData).
async function gql<T>(query: string, variables?: Record<string, unknown>, logLabel?: string | false): Promise<T> {
  let token = await getFFAccessToken();
  let authRetried = false;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const res = await fetch(GQL_ENDPOINT, {
      method:  "POST",
      headers: {
        "Content-Type":  "application/json",
        "Authorization": `Bearer ${token}`,
      },
      body: JSON.stringify({ query, variables }),
    });

    if (res.status === 401) {
      // Same revoked-token recovery as lib/wcl-client.ts's gql — refresh
      // once and retry; a failed refresh (or a second 401) clears the
      // stored session so the menu shows "Connect FFLogs" again, and
      // throws a login-shaped error instead of a raw HTTP failure.
      if (!authRetried) {
        authRetried = true;
        token = await refreshFFAccessToken();
        attempt--; // don't spend the 429 retry budget on the auth retry
        continue;
      }
      ffLogout();
      throw new Error(
        'FFLogs session expired — open the ☰ menu at the top left and choose "Connect FFLogs" to log in again.'
      );
    }

    if (res.status === 429) {
      // If a recent successful response already told us the hourly quota
      // is exhausted and the reset is more than a minute out, this 429
      // isn't a short burst — retrying for ~30s cannot fix it. Fail fast
      // with an accurate estimate instead of wasting the retry budget.
      const status = rateLimitTracker.status();
      if (rateLimitTracker.isQuotaExhausted() && status && status.secondsUntilReset > SHORT_RETRY_CEILING_SECONDS) {
        throw new Error(buildRateLimitErrorMessage("FFLogs", status));
      }

      if (attempt === MAX_RETRIES) {
        throw new Error(buildRateLimitErrorMessage("FFLogs", rateLimitTracker.status()));
      }

      // Cloudflare's 429 challenge page doesn't reliably send a
      // Retry-After header, so fall back to exponential backoff + jitter
      // when it's absent.
      const retryAfterHeader  = res.headers.get("retry-after");
      const retryAfterSeconds = retryAfterHeader ? Number(retryAfterHeader) : null;

      // A large Retry-After is an IP-level block, not a short burst — see
      // MAX_RETRY_AFTER_SECONDS. Fail fast instead of sleeping through it.
      if (retryAfterSeconds !== null && retryAfterSeconds > MAX_RETRY_AFTER_SECONDS) {
        throw new Error(
          `FFLogs rate limit (429) — this looks like an IP-level block rather ` +
          `than a short burst. Retry after ~${formatWaitTime(retryAfterSeconds)}.`
        );
      }

      const waitMs = retryAfterSeconds !== null ? retryAfterSeconds * 1000 : backoffDelayMs(attempt);

      console.warn(
        `[FFL] 429 rate limited — retrying in ${Math.round(waitMs)}ms ` +
        `(attempt ${attempt + 1}/${MAX_RETRIES})`
      );

      await sleep(waitMs);
      continue;
    }

    if (!res.ok) {
      throw new Error(`FFLogs request failed (${res.status}): ${await res.text()}`);
    }

    const json = await res.json();
    rateLimitTracker.capture(json.data);

    // Raw response dump — this is the single choke point every FFLogs query
    // (report + all per-fight event fetches) passes through, so logging here
    // captures everything. Useful for confirming field names/shapes directly
    // from a live report instead of guessing from schema docs. Safe to
    // comment out once you're done collecting sample data — it is verbose
    // on large reports.
    if (logLabel !== false) {
      console.log(`[FFL raw response]${logLabel ? ` — ${logLabel}` : ""}`, { query, variables, json });
    }

    if (json.errors?.length) {
      throw new Error(`FFLogs GraphQL error: ${json.errors[0].message}`);
    }

    return json.data as T;
  }

  // Unreachable — the loop above always returns or throws — but keeps
  // TypeScript happy about a guaranteed return type.
  throw new Error("FFLogs request failed: exhausted retry loop unexpectedly.");
}

// ─── Raw FFLogs types ─────────────────────────────────────────────────────────

export type FFLFight = {
  id:              number;
  name:            string;
  startTime:       number;    // ms from report start
  endTime:         number;    // ms from report start
  kill:            boolean | null;
  friendlyPlayers: number[];
  // Phase metadata (lib/pull-phases.ts). Absent in reports fetched before
  // it was requested; transitions can be null on a whole report.
  encounterID?:      number | null;
  lastPhase?:        number | null;
  phaseTransitions?: { id: number; startTime: number }[] | null;
  // Not from the API: set by fetchFFReport from the report-level `phases`.
  encounterPhases?:  EncounterPhase[];
};

export type FFLActor = {
  id:      number;
  name:    string;
  type:    string;    // e.g. "Player", "NPC", "Boss"
  subType: string;    // FFXIV job name in PascalCase, e.g. "WhiteMage", "DarkKnight"
                      // May be "Unknown" for NPC actors
                      //
                      // Raid-error enemy detection (error-detection.ts
                      // "enemyCast" trigger) treats anything NOT `type ===
                      // "Player"` as a valid enemy source (bosses can come
                      // back typed "NPC" or "Boss" depending on the fight) —
                      // see log-transforms.ts fflBuildEnemyCastEvents/fflBuildEnemyBuffEvents.
  // The owning player's actor id, on type "Pet" actors (Esteem, Bunshin,
  // Earthly Star, Automaton Queen, fairies, Summoner's demis). Absent on
  // reports fetched before 2026-10-12; log-transforms.ts falls back to the
  // pet's job then.
  petOwner?: number | null;
  // Only requested by the replay fetch: the game's BNpcBase id for NPCs
  // (hitbox lookup) and FFLogs' icon name ("Boss", "NPC", a job).
  gameID?: number;
  icon?: string;
};

// A single ability/action used anywhere in the report. Fetched once per
// report via masterData and used to resolve abilityGameID on any event that
// doesn't already carry an embedded ability.name — replacing the previous
// "Ability {id}" fallback with a real name in the vast majority of cases.
//
// NOTE: field names are a best guess, mirrored from the WCL schema (FFLogs
// and WarcraftLogs share the same GraphQL platform/schema conventions). If
// the live schema differs, GraphQL will surface a "Cannot query field"
// error — verify via the API explorer at https://www.fflogs.com/api/v2/client.
export type FFLGameAbility = {
  gameID: number;
  name:   string;
  icon?:  string;
  // Damage type as a numeric string: "128" physical, "1024" magical, "32"
  // unaspected (% mitigation doesn't apply). Read by the mitigation
  // analysis (lib/mitigation/). Absent in reports fetched before the field
  // was requested.
  type?:  string;
};

// FFLogs death events — the killing ability is carried on the event itself.
// `ability` may be absent for environmental/fall deaths; handle defensively.
// 2) Death event shape (#10)
export type FFLDeathEvent = {
  timestamp:  number;
  type:       "death";
  sourceID:   number;
  targetID:   number;
  abilityGameID?: number;
  // FFLogs' actual killing-blow field — mirrors WCL's killingAbilityGameID.
  // Absent for environmental deaths (sourceID === -1).
  killingAbilityGameID?: number;
  killerID?:       number;
  killerInstance?: number;
  ability?:   {
    name:     string;
    abilityIcon?: string;
    gameID?:  number;
  } | null;
};

// FFLogs combatant info — carries the job ID for each player.
export type FFLCombatantInfoEvent = {
  timestamp: number;
  type:      "combatantinfo";
  sourceID:  number;
  // FFLogs may expose specID or a job field; we rely on the actor.subType
  // from masterData which is more reliably populated.
  // Gear stats: present only for the player who recorded the log (ACT's
  // PlayerStats line). Everyone else gets simulatedCrit / simulatedDirectHit,
  // FFLogs' estimate from that fight's hits, not gear (checked on
  // jN3XDrf2z8PmLgRJ, 2026-10-08).
  criticalHit?:   number;
  directHit?:     number;
  determination?: number;
  // The recorder's speed stats: their exact GCD tier.
  skillSpeed?:    number;
  spellSpeed?:    number;
};

export type FFLCastEvent = {
  timestamp:     number;
  // "begincast" is the start of a cast-time action; "cast" is the signal
  // that it actually went off. The events query can surface both — an
  // "enemyCast" raid-error rule only counts "cast" (see log-transforms.ts
  // fflBuildEnemyCastEvents), since an interrupted cast never reaches "cast".
  type:          "cast" | "begincast";
  sourceID:      number;
  // Distinguishes concurrent copies of the same NPC actor — e.g. each Black
  // Hole tether is a separate instance of the "black hole" NPC; this is the
  // only field that says which one cast a given tether. Mirrors
  // FFLDamageEvent.sourceInstance.
  sourceInstance?: number;
  targetID?:     number;
  abilityGameID: number;
  ability?: {
    name:       string;
    abilityIcon?: string;
    gameID?:    number;
  } | null;
  // Resource fields (present when includeResources: true) — nested under
  // sourceResources/targetResources, same shape FFLDamageEvent uses, NOT
  // flat on the event (an earlier version of this type wrongly declared
  // flat x/y/facing fields that never matched the real API response and
  // were consequently never read anywhere). `facing` (present here but not
  // on damage events) is the actor's orientation at cast time — used by
  // blackhole-strategy.ts to read Kefka's facing as the Black Hole
  // mechanic's directional reference, since his logged x/y stays pinned at
  // arena center the whole phase (see blackhole-strategy.ts's module
  // comment for the full story).
  // mp / maxMP: the caster's MP (player casts too; the Dark Knight MP check).
  sourceResources?: { x?: number; y?: number; facing?: number; hitPoints?: number; maxHitPoints?: number; mp?: number; maxMP?: number };
  targetResources?: { x?: number; y?: number; facing?: number; hitPoints?: number; maxHitPoints?: number };
  // "begincast" only: the cast time after speed, in ms. The matching "cast"
  // lands ~0.5s before the bar ends (the slidecast point), so the cast
  // lock ends at begincast + duration, not at the "cast" event.
  duration?:     number;
};

// 3) Damage event shape (#8) — nested resources, not flat
export type FFLDamageEvent = {
  timestamp:     number;
  // "calculateddamage" is FFLogs' preview/prediction record for a hit,
  // normally followed by a "damage" event once it actually lands — except
  // when the hit is fully absorbed to 0 net damage, in which case NO
  // "damage" follow-up ever arrives and the "calculateddamage" record
  // (tagged `unpaired: true`) is the only trace of it. See the onlyLanded
  // filter in fetchFFightData below, which relies on both of these fields.
  type:          "damage" | "calculateddamage";
  sourceID:      number;
  // Distinguishes multiple simultaneous copies of the same NPC actor —
  // e.g. each Forsaken tower is a separate instance of one actor, and this
  // is the only field that says WHICH tower dealt a given soak hit.
  sourceInstance?: number;
  targetID:      number;
  abilityGameID: number;
  ability?: {
    name:        string;
    abilityIcon?: string;
    gameID?:     number;
  } | null;
  amount:        number;
  overkill?:     number;
  // Dot-separated list of ability IDs for every buff active on the TARGET
  // at the moment of this hit (e.g. "1001191.1001832." = Rampart +
  // Camouflage), FFLogs' own live view of "what mitigations were up when
  // this damage landed" — the same data the FFLogs website's damage-taken
  // panel decorates each hit with. Present on every damage/calculateddamage
  // event observed so far (report rXBbzFV49hd1QPwf), not just fatal ones.
  buffs?:        string;
  // Set on a "calculateddamage" event that never receives a matching
  // "damage" event — see the `type` comment above.
  unpaired?:     boolean;
  tick?:         boolean;   // ← added — mirrors WCLDamageEvent.tick
  // FFLogs nests the post-hit health snapshot here, not as flat fields.
  // x/y are the actor's position at the moment of the hit, in FFLogs'
  // centi-yalm map units (arena center of the Forsaken room = 10000,10000).
  targetResources?: { hitPoints?: number; maxHitPoints?: number; x?: number; y?: number };
  sourceResources?: { hitPoints?: number; maxHitPoints?: number; x?: number; y?: number };
  // Kept as a fallback only — rarely populated on FFLogs "damage" events.
  hitPoints?:    number;
  maxHitPoints?: number;
  // Mitigation breakdown (docs/archive/mitigation-redesign.md, "Data check
  // findings"). amount + absorbed + mitigated = unmitigatedAmount.
  // `multiplier` is the product of every % modifier on the hit, rounded to
  // 2 decimals; it includes vulnerability-up and excludes block. All four
  // are absent on 0-amount hits (full absorbs, invulnerable, unpaired).
  unmitigatedAmount?: number;
  multiplier?:   number;
  absorbed?:     number;
  mitigated?:    number;
  blocked?:      number;
  hitType?:      number;
  // Outgoing damage (docs/archive/damage-analysis-plan.md, "Data check findings"):
  // hitType 2 = crit; `directHit` is separate. On damageDone, `multiplier`
  // holds only damage-% modifiers, not crit/DH-rate buffs. `bonusPercent`
  // appears on combo and positional actions. Simulated DoT ticks carry
  // FFLogs' own damage-per-potency estimate, `actorPotencyRatio`, and the
  // game's crit chance (`expectedCritRate`, thousandths) and direct-hit
  // chance (`directHitPercentage`, 0-1) at the tick, buffs included.
  directHit?:    boolean;
  bonusPercent?: number;
  simulated?:    boolean;
  actorPotencyRatio?: number;
  expectedCritRate?: number;
  directHitPercentage?: number;
  targetInstance?: number;
};

export type FFLHealEvent = {
  timestamp:     number;
  // The healing stream also carries shield absorbs ("absorbed", one per
  // shield on the target per hit, 0-amount when that shield took nothing),
  // the shield's "removebuff", and "calculatedheal" previews.
  type:          "heal" | "calculatedheal" | "absorbed" | "removebuff";
  sourceID:      number;
  targetID:      number;
  // "absorbed" only: the actor whose hit was absorbed, and that hit's
  // ability.
  attackerID?:   number;
  extraAbilityGameID?: number;
  abilityGameID: number;
  ability?: {
    name:        string;
    abilityIcon?: string;
    gameID?:     number;
  } | null;
  amount:        number;
  overheal?:     number;
  // Same shape as FFLDamageEvent's — the query already requests it
  // (includeResources: true) but nothing read it until the Forsaken
  // cone-bait-too-far rule needed a position source for players who
  // aren't taking damage (an idle bait candidate has no damageTaken
  // entries to fall back on, but is almost always receiving raid heals).
  targetResources?: { hitPoints?: number; maxHitPoints?: number; x?: number; y?: number };
};

export type FFLDebuffEvent = {
  timestamp:     number;
  // "refreshdebuff" only comes back on the enemyDebuffs stream.
  type:          "applydebuff" | "removedebuff" | "refreshdebuff" | "applydebuffstack" | "removedebuffstack";
  sourceID:      number;
  targetID:      number;
  targetInstance?: number;
  abilityGameID: number;
  // The specific attack that CAUSED this debuff application (e.g. which
  // boss cast applied Damage Down) — present on some FFLogs debuff events
  // (e.g. "Blizzard III Blowout" applying 1002911) without needing any
  // extra query fields; already came back in every capture checked.
  // Resolved to a name via abilityMap in fflDebuffToPlayerEvent.
  extraAbilityGameID?: number;
  // Opaque per-application payload FFLogs passes through from the game's
  // StatusEffect packet. Almost always absent/meaningless, but Dancing Mad
  // Phase 4 uses it as the ONLY machine-readable real/fake signal: status
  // 1002056 applied to Neo Exdeath / Chaos carries an even value for a REAL
  // mechanic and an odd one for a FAKE one (see
  // lib/mechanics/ffxiv/dancingmad/kefka-says.ts). Only ever populated on
  // the ENEMY-hostility debuff stream — see enemyDebuffEvents below.
  extraInfo?: number;
  // The new stack count on "applydebuffstack" (FRU's Lightsteeped).
  stack?: number;
  // The status's full length in ms on an apply (FRU P3's Spell-in-Waiting
  // timers: 10000 / 20000 / 30000 fires, 10000 / 29000 / 38000 Waters).
  duration?: number;
  ability?: {
    name:        string;
    abilityIcon?: string;
    gameID?:     number;
  } | null;
};

// Head markers (the icons the game paints over an actor's head). FFLogs
// exposes these ONLY through `dataType: All`, so they're fetched with a
// server-side filterExpression rather than a dataType of their own — see
// FIGHT_EVENTS_QUERY. `markerID` is the game's marker index; Dancing Mad
// Phase 4 encodes Kefka's ice/lightning real-vs-fake state in it
// (675 ice fake / 676 ice real / 677 lightning fake / 678 lightning real).
// `abilityGameID` is always 0 on these — the marker is the whole payload.
export type FFLHeadMarkerEvent = {
  timestamp:      number;
  type:           "headmarker";
  sourceID:       number;
  sourceInstance?: number;
  targetID:       number;
  abilityGameID:  number;
  markerID:       number;
};

// A tether forming, fetched in the same filtered stream as head markers.
// The log marks only when a tether forms (each take), never when it
// breaks. `tetherID` is the game's tether kind (The Omega Protocol's
// Blaster is 89; its source is the player taking it, its target Omega).
export type FFLTetherEvent = {
  timestamp:       number;
  type:            "tether";
  sourceID:        number;
  sourceInstance?: number;
  targetID:        number;
  targetInstance?: number;
  tetherID:        number;
};

// Mirrors FFLDebuffEvent, but for buffs. Needed for the "enemyBuffApplied"
// raid-error trigger. Only ever fetched with hostilityType: "Enemies" — see
// fetchFFightData below — because that's the whole point (a boss gaining a
// buff, not a player).
export type FFLBuffEvent = {
  timestamp:     number;
  type:          "applybuff" | "removebuff" | "refreshbuff" | "applybuffstack" | "removebuffstack";
  sourceID:      number;
  targetID:      number;
  abilityGameID: number;
  // On applies/refreshes: the status's full length in ms (the player-buff
  // stream uses it to tell an expired proc from a consumed one).
  duration?:     number;
  // On stack changes: the new stack count.
  stack?:        number;
  ability?: {
    name:        string;
    abilityIcon?: string;
    gameID?:     number;
  } | null;
};

export type FFLEvent =
  | FFLDeathEvent
  | FFLCombatantInfoEvent
  | FFLCastEvent
  | FFLDamageEvent
  | FFLHealEvent
  | FFLDebuffEvent
  | FFLBuffEvent
  | FFLHeadMarkerEvent
  | FFLTetherEvent;

export type FFLReport = {
  title:      string;
  code:       string;
  // Epoch ms of when the log itself started recording — see WCLReport's
  // matching field for why this is optional.
  startTime?: number;
  // Phase names per encounter (lib/pull-phases.ts).
  phases?:    ReportEncounterPhases[] | null;
  fights:     FFLFight[];
  masterData: {
    actors:    FFLActor[];
    abilities: FFLGameAbility[];
  };
};

// ─── Query: Report fights + roster ───────────────────────────────────────────

const REPORT_QUERY = /* graphql */`
  query GetFFReport($code: String!) {
    rateLimitData {
      limitPerHour
      pointsSpentThisHour
      pointsResetIn
    }
    reportData {
      report(code: $code) {
        title
        code
        startTime
        phases {
          encounterID
          separatesWipes
          phases {
            id
            name
            isIntermission
          }
        }
        fights(killType: Encounters) {
          id
          name
          startTime
          endTime
          kill
          friendlyPlayers
          encounterID
          lastPhase
          phaseTransitions {
            id
            startTime
          }
        }
        masterData(translate: true) {
          actors {
            id
            name
            type
            subType
            petOwner
          }
          abilities {
            gameID
            name
            icon
            type
          }
        }
      }
    }
  }
`;

type ReportQueryResult = {
  reportData: {
    report: FFLReport;
  };
};

export async function fetchFFReport(reportCode: string): Promise<FFLReport> {
  const data = await gql<ReportQueryResult>(REPORT_QUERY, { code: reportCode }, `report ${reportCode}`);
  const report = data.reportData.report;
  attachEncounterPhases(report.fights, report.phases);
  return report;
}

/**
 * Per-boss "Pull N" console labels for every fight in a report, keyed by
 * fight id — mirrors buildFightLogLabels in wcl-client.ts (see that
 * comment for usage rules).
 */
export function buildFFFightLogLabels(fights: FFLFight[]): Map<number, string> {
  const labels = new Map<number, string>();
  const nameCounters = new Map<string, number>();
  for (const fight of [...fights].sort((a, b) => a.startTime - b.startTime)) {
    const name = fight.name ?? "Unknown Fight";
    const next = (nameCounters.get(name) ?? 0) + 1;
    nameCounters.set(name, next);
    labels.set(fight.id, `${name} Pull ${next}`);
  }
  return labels;
}

// ─── Query: ALL event types for a single fight, merged into one request ─────
//
// Previously this was 9 separate HTTP requests per fight (Deaths,
// CombatantInfo, Casts, DamageDone, DamageTaken, Healing, Debuffs, enemy
// Casts, enemy Buffs), fired via Promise.all in fetchFFightData. On a large
// report (many fights × up to 3 fights fetched concurrently, see
// FIGHT_FETCH_CONCURRENCY in app/page.tsx) that's a big burst of HTTP
// requests, which is what actually trips FFLogs' Cloudflare-level 429 —
// that's a request-RATE limit, distinct from the GraphQL API's own hourly
// points quota (see lib/rate-limit.ts).
//
// GraphQL aliases let us ask for the same `events` field 9 times with
// different arguments in a SINGLE request instead — each event type gets
// its own alias and its own `$xStart` pagination cursor variable (since
// different event types can have entirely different amounts of data and
// therefore need to paginate independently, even though they share the
// same $code/$fightIDs/$endTime).
//
// This also satisfies the "request only the specific fields you need"
// guidance — every one of these streams is actually consumed by
// log-transforms.ts or by a mechanic module, so nothing extraneous is
// being pulled in per fight.
//
// TWO EDITING PITFALLS inside this template literal, each of which has
// cost a debugging session:
//   - A "//" comment breaks FFLogs' GraphQL parser (it reports a stray
//     "\/"). Use "#" for comments in here.
//   - A backtick anywhere in those comments TERMINATES the template
//     literal and produces a wall of nonsense TS syntax errors. Never
//     quote an identifier with backticks in this block.
const FIGHT_EVENTS_QUERY = /* graphql */`
  query GetFFightEvents(
    $code:               String!
    $fightIDs:            [Int]!
    $endTime:             Float!
    $deathsStart:         Float!
    $combatantInfoStart:  Float!
    $castsStart:          Float!
    $damageDoneStart:     Float!
    $damageTakenStart:    Float!
    $healingStart:        Float!
    $debuffsStart:        Float!
    $enemyCastsStart:     Float!
    $enemyBuffsStart:     Float!
    $enemyDamageTakenStart: Float!
    $enemyDebuffsStart:   Float!
    $enemyDebuffFilter:   String!
    $headMarkersStart:    Float!
    $headMarkerFilter:    String!
    $playerBuffsStart:    Float!
    $playerBuffFilter:    String!
  ) {
    rateLimitData {
      limitPerHour
      pointsSpentThisHour
      pointsResetIn
    }
    reportData {
      report(code: $code) {
        deaths: events(
          fightIDs: $fightIDs, startTime: $deathsStart, endTime: $endTime,
          dataType: Deaths, includeResources: true
        ) { data nextPageTimestamp }

        combatantInfo: events(
          fightIDs: $fightIDs, startTime: $combatantInfoStart, endTime: $endTime,
          dataType: CombatantInfo, includeResources: true
        ) { data nextPageTimestamp }

        casts: events(
          fightIDs: $fightIDs, startTime: $castsStart, endTime: $endTime,
          dataType: Casts, includeResources: true
        ) { data nextPageTimestamp }

        damageDone: events(
          fightIDs: $fightIDs, startTime: $damageDoneStart, endTime: $endTime,
          dataType: DamageDone, includeResources: true
        ) { data nextPageTimestamp }

        damageTaken: events(
          fightIDs: $fightIDs, startTime: $damageTakenStart, endTime: $endTime,
          dataType: DamageTaken, includeResources: true
        ) { data nextPageTimestamp }

        healing: events(
          fightIDs: $fightIDs, startTime: $healingStart, endTime: $endTime,
          dataType: Healing, includeResources: true
        ) { data nextPageTimestamp }

        debuffs: events(
          fightIDs: $fightIDs, startTime: $debuffsStart, endTime: $endTime,
          dataType: Debuffs, includeResources: true
        ) { data nextPageTimestamp }

        enemyCasts: events(
          fightIDs: $fightIDs, startTime: $enemyCastsStart, endTime: $endTime,
          dataType: Casts, hostilityType: Enemies, includeResources: true
        ) { data nextPageTimestamp }

        enemyBuffs: events(
          fightIDs: $fightIDs, startTime: $enemyBuffsStart, endTime: $endTime,
          dataType: Buffs, hostilityType: Enemies, includeResources: true
        ) { data nextPageTimestamp }

        # Damage the ENEMY took (hostilityType: Enemies + DamageTaken) is
        # the same underlying hits as our own "damageDone" above, just
        # queried from the boss's side — and FFLogs populates
        # sourceResources (the ATTACKING PLAYER's own position/facing) on
        # these specifically, where the friendly-side damageDone/casts
        # queries never do (confirmed 2026-07-24: damageDone/casts always
        # carry only targetResources — the enemy's position — never
        # sourceResources, across every event checked). This is the ONLY
        # way to get a player's own position from something they DID
        # (attacked) rather than something that happened TO them (hit,
        # healed) — see lib/mechanics/ffxiv/dancingmad/stompies.ts's
        # module comment for why that density gap mattered.
        enemyDamageTaken: events(
          fightIDs: $fightIDs, startTime: $enemyDamageTakenStart, endTime: $endTime,
          dataType: DamageTaken, hostilityType: Enemies, includeResources: true
        ) { data nextPageTimestamp }

        # Debuffs on NPCs. Distinct from debuffs above (friendlies only) and
        # from enemyBuffs (Buffs, not Debuffs) — neither returns these.
        # Carries the hidden extraInfo real/fake signal Dancing Mad Phase 4
        # needs (status 1002056 on Neo Exdeath / Chaos, even = real,
        # odd = fake); see FFLDebuffEvent.extraInfo and
        # lib/mechanics/ffxiv/dancingmad/kefka-says.ts.
        #
        # Filtered by target.type rather than hostilityType: Enemies, which
        # LOOKS like the right argument and silently returns a subset.
        # Confirmed on dQ8wmb1VhKt6yBXk fight 11: hostilityType: Enemies
        # returns Neo Exdeath's four 1002056 signals but none of Chaos's two,
        # because FFLogs does not classify that Chaos actor as an enemy —
        # the target-type filter returns all six. Cheap either way: a whole
        # 16-minute Dancing Mad pull is ~300 events in one page.
        enemyDebuffs: events(
          fightIDs: $fightIDs, startTime: $enemyDebuffsStart, endTime: $endTime,
          dataType: All, filterExpression: $enemyDebuffFilter, includeResources: false
        ) { data nextPageTimestamp }

        # Head markers. FFLogs has no dataType for these — they come back
        # ONLY under dataType: All, which for a long pull is ~50k events
        # across ~5 pages. filterExpression pushes the filter server-side
        # so the same fight returns 73 events in ONE page instead. The
        # expression is passed as a variable ($headMarkerFilter) rather than
        # inlined because it contains double quotes, which would otherwise
        # need escaping inside this template literal.
        headMarkers: events(
          fightIDs: $fightIDs, startTime: $headMarkersStart, endTime: $endTime,
          dataType: All, filterExpression: $headMarkerFilter, includeResources: false
        ) { data nextPageTimestamp }

        # Buffs on players, for the damage analysis: procs, job buffs and
        # raid-buff windows, which the damage-done buffs snapshot never
        # lists. Filtered server-side to the status ids in
        # lib/damage/ffxiv/buff-stream.ts (no mitigation, shields or food),
        # which cuts the stream by ~40%.
        playerBuffs: events(
          fightIDs: $fightIDs, startTime: $playerBuffsStart, endTime: $endTime,
          dataType: Buffs, filterExpression: $playerBuffFilter, includeResources: false
        ) { data nextPageTimestamp }
      }
    }
  }
`;

type EventStream<T> = { data: T[]; nextPageTimestamp: number | null };

type FightEventsQueryResult = {
  reportData: {
    report: {
      deaths:         EventStream<FFLDeathEvent>;
      combatantInfo:  EventStream<FFLCombatantInfoEvent>;
      casts:          EventStream<FFLCastEvent>;
      damageDone:     EventStream<FFLDamageEvent>;
      damageTaken:    EventStream<FFLDamageEvent>;
      healing:        EventStream<FFLHealEvent>;
      debuffs:        EventStream<FFLDebuffEvent>;
      enemyCasts:     EventStream<FFLCastEvent>;
      enemyBuffs:     EventStream<FFLBuffEvent>;
      enemyDamageTaken: EventStream<FFLDamageEvent>;
      enemyDebuffs:   EventStream<FFLDebuffEvent>;
      headMarkers:    EventStream<FFLHeadMarkerEvent>;
      playerBuffs:    EventStream<FFLBuffEvent>;
    };
  };
};

// One entry per alias in FIGHT_EVENTS_QUERY above. Order doesn't matter,
// it's just used to loop generically over every stream when paginating.
const STREAM_KEYS = [
  "deaths", "combatantInfo", "casts", "damageDone",
  "damageTaken", "healing", "debuffs", "enemyCasts", "enemyBuffs", "enemyDamageTaken",
  "enemyDebuffs", "headMarkers", "playerBuffs",
] as const;

type StreamKey = typeof STREAM_KEYS[number];

// FFLogs filterExpressions for the two dataType: All aliases — see the query
// comments for why each needs one.
// Tethers ride in the same stream (a few dozen per pull as well).
const HEAD_MARKER_FILTER  = 'type="headmarker" or type="tether"';
const ENEMY_DEBUFF_FILTER =
  'target.type="npc" and (type="applydebuff" or type="removedebuff" or type="refreshdebuff")';

// Safety valve — an unexpected/never-terminating pagination loop shouldn't
// be able to hang an import forever. 200 pages per fight is already far
// beyond anything a real fight should ever need.
const MAX_PAGES_PER_FIGHT = 200;

// ─── Public: fetch everything for a fight ────────────────────────────────────

export type FFLFightData = {
  fight:             FFLFight;
  actors:            FFLActor[];
  deathEvents:       FFLDeathEvent[];
  combatantInfos:    FFLCombatantInfoEvent[];
  castEvents:        FFLCastEvent[];       // friendly-hostility casts (players) — unchanged behavior
  damageDoneEvents:  FFLDamageEvent[];
  damageTakenEvents: FFLDamageEvent[];
  healingEvents:     FFLHealEvent[];
  debuffEvents:      FFLDebuffEvent[];     // friendly-hostility debuffs (players) — unchanged behavior
  enemyCastEvents:   FFLCastEvent[];       // hostilityType: Enemies, feeds "enemyCast" rules
  enemyBuffEvents:   FFLBuffEvent[];       // hostilityType: Enemies, feeds "enemyBuffApplied" rules
  // hostilityType: Enemies + DamageTaken — the boss's own damage-taken
  // events, i.e. damage PLAYERS DEALT. Only reason this is fetched at all:
  // FFLogs populates sourceResources (the attacking player's own position)
  // on these specifically — see FIGHT_EVENTS_QUERY's comment.
  enemyDamageTakenEvents: FFLDamageEvent[];
  // Debuffs applied to NPCs (target.type filter, NOT hostilityType — see the
  // query comment). Fetched for the `extraInfo` real/fake signal Dancing Mad
  // Phase 4 encodes there.
  enemyDebuffEvents: FFLDebuffEvent[];
  // dataType: All filtered server-side to type="headmarker" or "tether"
  // (tethers since 2026-10-23; older captures hold head markers only).
  headMarkerEvents:  (FFLHeadMarkerEvent | FFLTetherEvent)[];
  // Friendly Buffs, filtered by playerBuffFilter. Absent on samples
  // fetched before the stream existed.
  playerBuffEvents?: FFLBuffEvent[];
};

/**
 * Fetches all event types for a single FF fight — as ONE merged GraphQL
 * request per page (see FIGHT_EVENTS_QUERY above), instead of the previous
 * 9 parallel requests. Each of the 9 event streams paginates independently
 * via its own cursor: once a stream's nextPageTimestamp comes back null (or
 * >= the fight's endTime) it's "done" and its cursor is pinned to endTime,
 * so subsequent merged requests cost it a cheap empty page instead of a
 * whole separate HTTP round-trip. In the common case (no single event type
 * needs more than one page) this whole function costs exactly ONE request.
 *
 * Actors are passed in from report-level masterData to avoid re-fetching.
 * All data is fetched eagerly so downstream components read from memory only.
 */
export async function fetchFFightData(
  reportCode: string,
  fight:      FFLFight,
  actors:     FFLActor[],
  reportStartedAt: number | undefined, // report.startTime: which buffs are fetched depends on the patch
  logLabel?:  string,      // e.g. from buildFFFightLogLabels — tags console dumps
  skipConsoleDump = false, // true for callers (e.g. scripts/fetch-ff-report.js) that
                            // persist the result themselves
  eventsFrom?: number,      // sample scripts only: absolute report-ms where the bulky
                            // streams start. deaths/combatantInfo still start at
                            // fight.startTime, so fight-relative offsets still hold.
  eventsTo?: number         // sample scripts only: absolute report-ms where the bulky
                            // streams stop. deaths/combatantInfo still run to the end.
): Promise<FFLFightData> {
  const endTime = fight.endTime;
  const bulkyEnd = Math.min(endTime, eventsTo ?? endTime);
  const stopAt = (key: StreamKey) => (key === "deaths" || key === "combatantInfo" ? endTime : bulkyEnd);
  const label   = logLabel ?? `${fight.name ?? "Unknown Fight"} (fight ${fight.id})`;
  const from    = Math.max(fight.startTime, eventsFrom ?? fight.startTime);

  const cursors: Record<StreamKey, number> = {
    deaths: fight.startTime, combatantInfo: fight.startTime, casts: from,
    damageDone: from, damageTaken: from, healing: from,
    debuffs: from, enemyCasts: from, enemyBuffs: from,
    enemyDamageTaken: from, enemyDebuffs: from,
    headMarkers: from, playerBuffs: from,
  };
  const done: Record<StreamKey, boolean> = {
    deaths: false, combatantInfo: false, casts: false, damageDone: false,
    damageTaken: false, healing: false, debuffs: false, enemyCasts: false, enemyBuffs: false,
    enemyDamageTaken: false, enemyDebuffs: false, headMarkers: false, playerBuffs: false,
  };
  const collected: { [K in StreamKey]: FightEventsQueryResult["reportData"]["report"][K]["data"] } = {
    deaths: [], combatantInfo: [], casts: [], damageDone: [],
    damageTaken: [], healing: [], debuffs: [], enemyCasts: [], enemyBuffs: [],
    enemyDamageTaken: [], enemyDebuffs: [], headMarkers: [], playerBuffs: [],
  };

  let page = 0;
  while (STREAM_KEYS.some((k) => !done[k]) && page < MAX_PAGES_PER_FIGHT) {
    page += 1;

    const data = await gql<FightEventsQueryResult>(FIGHT_EVENTS_QUERY, {
      code:                reportCode,
      fightIDs:            [fight.id],
      endTime,
      deathsStart:         cursors.deaths,
      combatantInfoStart:  cursors.combatantInfo,
      castsStart:          cursors.casts,
      damageDoneStart:     cursors.damageDone,
      damageTakenStart:    cursors.damageTaken,
      healingStart:        cursors.healing,
      debuffsStart:        cursors.debuffs,
      enemyCastsStart:     cursors.enemyCasts,
      enemyBuffsStart:     cursors.enemyBuffs,
      enemyDamageTakenStart: cursors.enemyDamageTaken,
      enemyDebuffsStart:   cursors.enemyDebuffs,
      enemyDebuffFilter:   ENEMY_DEBUFF_FILTER,
      headMarkersStart:    cursors.headMarkers,
      headMarkerFilter:    HEAD_MARKER_FILTER,
      playerBuffsStart:    cursors.playerBuffs,
      playerBuffFilter:    playerBuffFilter(reportStartedAt),
    }, false); // per-page dump suppressed — see the single merged dump below

    const report = data.reportData.report;

    for (const key of STREAM_KEYS) {
      if (done[key]) continue; // already finished — ignore the (cheap, empty) page we still requested for it

      const stream = report[key];
      const stop = stopAt(key);
      (collected[key] as unknown[]).push(...(stop < endTime
        ? (stream.data as { timestamp: number }[]).filter((e) => e.timestamp <= stop)
        : stream.data));

      if (!stream.nextPageTimestamp || stream.nextPageTimestamp >= stop) {
        done[key] = true;
        cursors[key] = endTime;
      } else {
        cursors[key] = stream.nextPageTimestamp;
      }
    }
  }

  // See getFFDamageDone-Sample.json / getFFDamageTaken-Sample.json — FFLogs
  // emits a "calculateddamage" preview alongside the "damage" event that
  // actually lands. Only the latter carries the post-hit targetResources
  // snapshot; keeping both double-counts every hit.
  const onlyLanded = <T extends { type?: string; unpaired?: boolean }>(events: T[]) =>
    events.filter((e) => e.type === "damage" || (e.type === "calculateddamage" && e.unpaired === true));

  // ONE console dump per fight, all pages merged — see the WCL client's
  // fetchFightData for the full rationale. Same {query, variables, json}
  // shape a per-page dump used, so a saved file is a drop-in replacement.
  if (!skipConsoleDump) {
    console.log(`[FFL raw response] — ${label} (${page} page${page === 1 ? "" : "s"} merged)`, {
      query:     FIGHT_EVENTS_QUERY,
      variables: { code: reportCode, fightIDs: [fight.id], endTime },
      json: {
        data: {
          reportData: {
            report: Object.fromEntries(
              STREAM_KEYS.map((key) => [key, { data: collected[key], nextPageTimestamp: null }])
            ),
          },
        },
      },
    });
  }

  return {
    fight,
    actors,
    deathEvents:       collected.deaths,
    combatantInfos:    collected.combatantInfo,
    castEvents:        collected.casts,
    damageDoneEvents:  onlyLanded(collected.damageDone),   // previews dropped again in log-transforms' players
    damageTakenEvents: onlyLanded(collected.damageTaken),
    healingEvents:     collected.healing,
    debuffEvents:      collected.debuffs,
    enemyCastEvents:   collected.enemyCasts,
    enemyBuffEvents:   collected.enemyBuffs,
    enemyDamageTakenEvents: onlyLanded(collected.enemyDamageTaken),
    enemyDebuffEvents: collected.enemyDebuffs,
    headMarkerEvents:  collected.headMarkers,
    playerBuffEvents:  collected.playerBuffs,
  };
}

// ─── Query: Replay positions (lib/replay/ffxiv-replay.ts) ───────────────────
//
// Every resource-carrying event of ONE fight, for the top-down replay.
// Separate from fetchFFightData on purpose: it is several times larger
// (both actors' resources on every cast, damage and heal event) and only
// runs when the user clicks Load replay. Actors come with it so the replay
// doesn't depend on report-level masterData being in memory (sample-data
// loads don't keep it).

const REPLAY_EVENTS_QUERY = `
  query($code: String!, $fightIDs: [Int]!, $startTime: Float!, $endTime: Float!, $filter: String!, $withActors: Boolean!) {
    rateLimitData { limitPerHour pointsSpentThisHour pointsResetIn }
    reportData {
      report(code: $code) {
        masterData(translate: true) @include(if: $withActors) {
          actors { id name type subType petOwner gameID icon }
          abilities { gameID name icon }
        }
        events(
          fightIDs: $fightIDs, startTime: $startTime, endTime: $endTime,
          dataType: All, includeResources: true, filterExpression: $filter, limit: 10000
        ) { data nextPageTimestamp }
      }
    }
  }
`;

type ReplayEventsQueryResult = {
  reportData: { report: {
    masterData?: { actors: FFLActor[]; abilities: { gameID: number; name: string; icon?: string }[] };
    events: { data: ReplayRawEvent[]; nextPageTimestamp: number | null };
  } };
};

type ReplayFightQueryResult = {
  reportData: { report: { fights: { id: number; startTime: number; endTime: number; maps: { id: number }[] | null }[] } };
};

export async function fetchFFReplayData(
  reportCode: string,
  fightId:    number,
  onProgress?: (fraction: number) => void,
): Promise<ReplayData> {
  const fightsData = await gql<ReplayFightQueryResult>(
    `query($code: String!, $fightIDs: [Int]!) { reportData { report(code: $code) { fights(fightIDs: $fightIDs) { id startTime endTime maps { id } } } } }`,
    { code: reportCode, fightIDs: [fightId] }, false,
  );
  const fight = fightsData.reportData.report.fights[0];
  if (!fight) throw new Error(`Fight ${fightId} not found in report ${reportCode}`);

  // A fight can list several maps (dungeons); FFLogs doesn't say when each
  // applies, so the replay uses the first.
  let map: ReplayMap | null = null;
  const mapId = fight.maps?.[0]?.id;
  if (mapId !== undefined) {
    const mapData = await gql<{ gameData: { map: ReplayMap | null } }>(
      `query($id: Int!) { gameData { map(id: $id) { id name filename sizeFactor offsetX offsetY } } }`,
      { id: mapId }, false,
    );
    map = mapData.gameData.map;
  }

  let actors: FFLActor[] = [];
  let abilityNames = new Map<number, string>();
  let abilityIcons = new Map<number, string>();
  const events: ReplayRawEvent[] = [];
  let cursor = fight.startTime;
  for (let page = 0; page < MAX_PAGES_PER_FIGHT; page++) {
    const data = await gql<ReplayEventsQueryResult>(REPLAY_EVENTS_QUERY, {
      code: reportCode, fightIDs: [fightId], startTime: cursor, endTime: fight.endTime,
      filter: REPLAY_EVENT_FILTER, withActors: page === 0,
    }, false);
    const report = data.reportData.report;
    if (report.masterData) {
      actors = report.masterData.actors;
      abilityNames = new Map(report.masterData.abilities.map((a) => [a.gameID, a.name]));
      abilityIcons = new Map(report.masterData.abilities.filter((a) => a.icon).map((a) => [a.gameID, a.icon!]));
    }
    events.push(...report.events.data);
    const next = report.events.nextPageTimestamp;
    if (!next || next >= fight.endTime) break;
    cursor = next;
    onProgress?.((next - fight.startTime) / Math.max(1, fight.endTime - fight.startTime));
  }
  return buildReplayData(reportCode, fightId, fight.startTime, fight.endTime, events, actors, abilityNames, map, abilityIcons);
}

// ─── Query: Interrupts table ─────────────────────────────────────────────────
//
// FFLogs mirror of lib/wcl-client.ts's fetchInterruptsTable — see that
// file's header comment for the full rationale (it's a pure aggregate,
// no per-kick timestamps or target-instance data beyond what castEvents
// already gives this codebase). Fetched for cross-checking, not as a new
// detection input.
export type FFLInterruptsTable = {
  data: {
    entries: Array<{
      entries: Array<{
        name:                     string;
        guid:                     number;
        spellsBegun:              number;
        spellsCompleted:          number;
        spellsInterrupted:        number;
        spellChannelsInterrupted: number;
        details: Array<{
          name:      string;
          id:        number;
          total:     number;
          abilities: Array<{ name: string; total: number; type: number }>;
        }>;
        missedCasts: Array<{
          name:      string;
          id:        number;
          timestamp: number;
        }>;
      }>;
    }>;
    totalTime: number;
  };
};

const INTERRUPTS_TABLE_QUERY = /* graphql */`
  query GetInterrupts($code: String!, $fightIDs: [Int]!, $startTime: Float, $endTime: Float) {
    reportData {
      report(code: $code) {
        table(fightIDs: $fightIDs, dataType: Interrupts, startTime: $startTime, endTime: $endTime)
      }
    }
  }
`;

type InterruptsTableQueryResult = {
  reportData: {
    report: {
      table: FFLInterruptsTable;
    };
  };
};

export async function fetchFFInterruptsTable(
  reportCode: string,
  fight:      FFLFight,
  logLabel?:  string
): Promise<FFLInterruptsTable> {
  const data = await gql<InterruptsTableQueryResult>(
    INTERRUPTS_TABLE_QUERY,
    { code: reportCode, fightIDs: [fight.id], startTime: fight.startTime, endTime: fight.endTime },
    logLabel ? `${logLabel} interrupts` : false
  );
  return data.reportData.report.table;
}
