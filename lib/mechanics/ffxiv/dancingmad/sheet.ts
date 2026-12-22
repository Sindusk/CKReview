// lib/mechanics/ffxiv/dancingmad/sheet.ts
//
// Dancing Mad's fight sheet (contract: lib/mechanics/fight-sheet.ts):
// priorities, what ends a pull, and one-pull signals waiting for a second
// sighting. Written 2026-12-22 from the module headers, the rulings and the
// logs on disk; the module headers stay the authority on detection.
//
// Slots follow roles.ts: H1 the regen healer, H2 the shield healer, R1
// physical ranged, R2 caster, MT the tank the boss opens on, M1 the melee
// further west in the Wave Cannon conga.
//
// Counts in `source` ("N of M lived to T") are from the pulls on disk
// (2026-12-22: 44 pulls in 8 reports, 5 of them kills): pulls with exactly that
// many deaths in the window, Damage Down resets left out. Small numbers: most
// of the reviewed P1 pulls are in reports no longer on disk, and their rulings
// carry those entries.

import type { FightSheet } from "@/lib/mechanics/fight-sheet";

export const SHEET: FightSheet = {
  fight: "Dancing Mad",

  priorities: [
    // ── P1 ──
    {
      mechanic: "Revolting Ruin III", module: "ffxiv/dancingmad/phase1",
      order: ["MT", "OT"],
      rule: "The MT takes both hits. The OT provokes after the first so the second still lands on the MT. Everyone else stays out of the cone, south.",
      source: "user, 2026-07-30 (Q3GzJNZg64k1hLRm Pulls 26 and 29)",
      status: "confirmed",
    },
    {
      mechanic: "Graven Image halves", module: "ffxiv/dancingmad/graven-image",
      rule: "Tanks and healers take one half and DPS the other; which half is safe for whom changes per pull. MT and M1 take the north or south edge of their half in the spread.",
      source: "raid plan as quoted in the ruling on Q3GzJNZg64k1hLRm Pull 4 (2026-07-29); the exact spots are learned per report",
      status: "draft",
    },
    {
      mechanic: "Wave Cannon towers, tanks and healers", module: "ffxiv/dancingmad/phase1",
      order: ["H2", "H1", "OT", "MT"],
      rule: "Standing west to east in this order. Each carrier drops a tower at their own spot, and the players without a beam fill the open towers in the same west-to-east order.",
      source: "user, 2026-07-30 (Q3GzJNZg64k1hLRm Pull 23)",
      status: "confirmed",
    },
    {
      mechanic: "Wave Cannon towers, DPS", module: "ffxiv/dancingmad/phase1",
      order: ["M1", "M2", "R1", "R2"],
      rule: "Same rule, west to east in this order.",
      source: "user, 2026-07-30 (Q3GzJNZg64k1hLRm Pull 39)",
      status: "confirmed",
    },
    {
      mechanic: "Graven 2 stack", module: "ffxiv/dancingmad/graven2-strategy",
      rule: "Two valid plans: light parties on opposite sides (older), or all eight in one stack (newer). Which one the static plays now is unknown.",
      source: "user, 2026-07-30 (both plans are valid); the module reads the plan per pull",
      status: "draft",
    },
    {
      mechanic: "Graven 2 spread", module: "ffxiv/dancingmad/phase1",
      rule: "Either tanks and healers or the DPS spread. MT or M1 goes east, OT or M2 west; the other role stays on the boss's hitbox. The spots of H1, H2, R1 and R2 are unknown.",
      source: "user and the raid's strategy sheet, 2026-07-30 (Q3GzJNZg64k1hLRm Pull 31)",
      status: "confirmed",
    },
    {
      mechanic: "Confetti, first blast", module: "ffxiv/dancingmad/phase1",
      rule: "DPS stack with their holder on the east side, tanks and healers with theirs on the west. Holders stand due east or west; the stacks hug the hitbox.",
      source: "phase1.ts CONFETTI KNOCKBACK POSITIONING (reviewed 2026-07-29 and 2026-07-30 against replays)",
      status: "draft",
    },
    {
      mechanic: "Confetti, second blast", module: "ffxiv/dancingmad/phase1",
      rule: "Holder plus three others in every blast. The holders line up north and south, but which role goes where is unknown.",
      source: "the four-player count: user, 2026-07-30 (Pull 34); the axis is read from logs",
      status: "draft",
    },
    {
      mechanic: "Confetti, third blast", module: "ffxiv/dancingmad/phase1",
      rule: "Tanks and healers hug the hitbox north-west, DPS south-east; each holder stands a little further out behind their group and doesn't move.",
      source: "user, 2026-07-30 (Q3GzJNZg64k1hLRm Pull 41)",
      status: "confirmed",
    },
    {
      mechanic: "Tele-Trouncing arrow baits", module: "ffxiv/dancingmad/phase1",
      rule: "Fixed pairs: MT and R1 north, OT and R2 west, M1 and H1 south, M2 and H2 east. The melee-range player stands inside the arrow, the ranged one outside.",
      source: "user, 2026-07-30 (Q3GzJNZg64k1hLRm Pull 41) and 2026-07-31 (h2JvDkntZCaBgmLF Pull 10)",
      status: "confirmed",
    },
    {
      mechanic: "Tele-Trouncing uptime arrows", module: "ffxiv/dancingmad/phase1",
      rule: "Pulling both corner arrows one cell inward for uptime is allowed only in the north-east and south-west corners.",
      source: "user, 2026-08-10 (PM8HY9nJ7kTR4tdQ Pulls 19 and 24)",
      status: "confirmed",
    },
    {
      mechanic: "Graven 3 stack", module: "ffxiv/dancingmad/phase1",
      rule: "DPS stack north-west, tanks and healers south-east. The spread version has no recorded spots.",
      source: "phase1.ts GRAVEN 3 MYSTERY MAGIC (h2JvDkntZCaBgmLF Pull 27, 2026-07-31)",
      status: "draft",
    },
    // ── P2 ──
    {
      mechanic: "Forsaken teams", module: "ffxiv/dancingmad/forsaken",
      rule: "Partners are MT and H1, OT and H2, M1 and R1, M2 and R2. If either partner is handed Stack at the start, both soak towers 1, 2, 3 and 8; if neither is, both soak 4, 5, 6 and 7.",
      source: "user, 2026-07-22; the MT-H1 pair again 2026-08-03",
      status: "confirmed",
    },
    // ── P3 ──
    {
      mechanic: "Limit Cut spots", module: "ffxiv/dancingmad/limitcut",
      rule: "Eight spots on the rim, 45 degrees apart, taken in number order. The start and direction change per pull.",
      source: "read from every clean set on disk",
      status: "draft",
    },
    {
      mechanic: "Black Hole tethers", module: "ffxiv/dancingmad/blackhole-strategy",
      rule: "Each player takes three tethers in a row, by In Line number. The plan is Double Tether, DSA or SDA; which one the static plays, and whether \"Support\" there means healers, is unknown.",
      source: "blackhole-strategy.ts (the plan's shape is learned per report; the DSA or SDA label is a guess)",
      status: "draft",
    },
    {
      mechanic: "Thunder III", module: "ffxiv/dancingmad/exdeath",
      order: ["MT", "OT"],
      rule: "The MT takes the first hit (about 10:38) and the OT the second (about 10:41); the other tank stays clear.",
      source: "logs; the user confirmed only the second hit being the OT's, 2026-10-24 (gTkMH91DWRmLbNCn Pull 5)",
      status: "draft",
    },
    {
      mechanic: "Stompies: puddle baits and towers", module: "ffxiv/dancingmad/stompies",
      rule: "Group 1 is MT, H1, M1, R1; group 2 is OT, H2, M2, R2. From relative north, clockwise: tanks and healers bait at 0 and DPS at 180. For the towers, group 1 tanks and healers go to -45 and group 2 to +45; group 1 DPS go to 225 and group 2 to 135.",
      source: "user's compass review (stompies.ts GEOMETRY MODEL, 2026-07-24 session, one pull)",
      status: "confirmed",
    },
    {
      mechanic: "Stompies: Stomp-a-Mole pairs", module: "ffxiv/dancingmad/stompies",
      rule: "Pairs are MT and H1, OT and H2, M1 and R1, M2 and R2.",
      source: "user, 2026-10-24 (gTkMH91DWRmLbNCn Pull 1 11:47)",
      status: "confirmed",
    },
    // ── P4 ──
    {
      mechanic: "Kefka Says spreads and stacks", module: "ffxiv/dancingmad/kefka-says",
      rule: "Spreads: tanks and healers west, DPS east. Stacks: tanks and healers north, DPS south.",
      source: "observed groups only; the rules don't use compass spots",
      status: "draft",
    },
    // ── P5 ──
    {
      mechanic: "Maddening Orchestra", module: "ffxiv/dancingmad/ultima-kefka",
      rule: "The two tanks hold both Surprise debuffs, so both must be top two on enmity. The Surprise Holy tank then solos the tank stack under an invuln.",
      source: "enmity half: user, 2026-10-28 (BpAdkacQh63VCrRM Pull 5) and 2026-11-25 (6GDBJ1WY8br7zCHk Pull 5); the invuln half is from logs",
      status: "draft",
    },
    {
      mechanic: "Third tank stack after Orchestra 2", module: "ffxiv/dancingmad/ultima-kefka",
      rule: "Shared by both tanks. Whether the fault is the absent tank's or an invuln used too early is unknown.",
      source: "ultima-kefka.ts OPEN QUESTIONS",
      status: "draft",
    },
    {
      mechanic: "Celestriad towers", module: "ffxiv/dancingmad/ultima-kefka",
      rule: "Pairs are set by the first debuff (Fire, Ice, Lightning, none) and stay together for all three waves. When an element has two towers, the debuffed pair takes the first one clockwise and the pair with no debuff the other.",
      source: "user, 2026-10-28 (image, and BpAdkacQh63VCrRM Pull 1 16:09); held in about 30 waves",
      status: "confirmed",
    },
  ],

  wipeConditions: [
    // ── P1 ──
    {
      mechanic: "Revolting Ruin III", module: "ffxiv/dancingmad/phase1", phase: "P1",
      endsPull: "Either hit kills someone who isn't a tank.",
      ruleIds: ["ffxiv-phase1-revolting-ruin-non-tank-death"],
      source: "phase1.ts (Q3GzJNZg64k1hLRm Pull 26: six died to the second hit)",
      status: "draft",
    },
    {
      mechanic: "Graven 1 and Wave Cannon", module: "ffxiv/dancingmad/phase1", phase: "P1",
      endsPull: "Anyone dies or jumps between the first and second Mystery Magic (about 0:38-0:55): Wave Cannon and Confetti need all eight.",
      recoverable: "A death to the second Mystery Magic, once Wave Cannon has resolved.",
      ruleIds: ["ffxiv-phase1-graven-1-death-wipe", "ffxiv-phase1-unmitigated-explosion-wipe"],
      source: "user, 2026-07-31 (h2JvDkntZCaBgmLF Pull 12) and 2026-08-03 (Pull 47). Logs: 0 of 10 pulls with a death there reached P2; one played on to 3:28",
      status: "confirmed",
    },
    {
      mechanic: "Confetti", module: "ffxiv/dancingmad/phase1", phase: "P1",
      endsPull: "A Confetti holder dies to anything but the blast itself.",
      ruleIds: ["ffxiv-phase1-confetti-lost"],
      source: "user, 2026-07-30 (Q3GzJNZg64k1hLRm Pull 9: over even though the raid went on for 40s)",
      status: "confirmed",
    },
    {
      mechanic: "Graven 2", module: "ffxiv/dancingmad/phase1", phase: "P1",
      endsPull: "Anyone dies from the first puddles to the second Confetti blast.",
      recoverable: "A death to the last puddle ticks once all eight have survived that blast.",
      ruleIds: ["ffxiv-phase1-graven2-death-wipe"],
      source: "user, 2026-07-30 (Q3GzJNZg64k1hLRm Pull 31) and 2026-07-31 (h2JvDkntZCaBgmLF Pull 28)",
      status: "confirmed",
    },
    {
      mechanic: "Graven 2 puddles", module: "ffxiv/dancingmad/phase1", phase: "P1",
      endsPull: "A puddle detonates (Gravitational Explosion).",
      ruleIds: ["ffxiv-phase1-gravitational-explosion-wipe"],
      source: "phase1.ts: it one-shots the raid every time",
      status: "draft",
    },
    {
      mechanic: "Tele-Trouncing", module: "ffxiv/dancingmad/phase1", phase: "P1",
      endsPull: "Anyone dies to the third Confetti blast or to Indulgent Will or Idyllic Will.",
      ruleIds: ["ffxiv-phase1-tele-trouncing-death-wipe"],
      source: "user, 2026-07-30 (Q3GzJNZg64k1hLRm Pull 57)",
      status: "confirmed",
    },
    {
      mechanic: "Called reset", module: "ffxiv/dancingmad/phase1", phase: "P1",
      endsPull: "The mistake the group walked off for: a wrong arrow, or a Damage Down.",
      recoverable: "One player jumping alone to clear a Damage Down.",
      ruleIds: ["ffxiv-phase1-jumped-off-arena"],
      source: "user, 2026-10-24 (gTkMH91DWRmLbNCn Pulls 2 and 4) and 2026-10-28 (BpAdkacQh63VCrRM Pulls 2, 7 and 8)",
      status: "confirmed",
    },
    {
      mechanic: "Graven 3", module: "ffxiv/dancingmad/phase1", phase: "P1",
      endsPull: "Two or more die to it.",
      recoverable: "One death, if Kefka still drops below 15%.",
      source: "not built as a cutoff. Logs, deaths 3:00-3:25: one 1 of 2 reached P2, four or more 0 of 2",
      status: "draft",
    },
    {
      mechanic: "P1 HP check", module: "ffxiv/dancingmad/phase1", phase: "P1",
      endsPull: "Kefka is above 15% when he becomes untargetable (about 3:23).",
      ruleIds: ["ffxiv-phase1-enrage-check-missed"],
      source: "user, 2026-07-31 (h2JvDkntZCaBgmLF Pull 23)",
      status: "confirmed",
    },
    // ── P2 ──
    {
      mechanic: "Forsaken towers", module: "ffxiv/dancingmad/forsaken", phase: "P2",
      endsPull: "Anyone dies from the Forsaken cast (about 3:57) through tower 7 (about 5:12).",
      recoverable: "A death at tower 8.",
      ruleIds: ["ffxiv-forsaken-death-during-forsaken"],
      source: "user, 2026-08-03 (h2JvDkntZCaBgmLF Pull 33). Logs: 0 of 5 pulls with a death there reached Limit Cut",
      status: "confirmed",
    },
    {
      mechanic: "P2 HP check (Ultimate Embrace)", module: "ffxiv/dancingmad/forsaken", phase: "P2",
      endsPull: "Kefka is still alive when the last Ultimate Embrace completes.",
      ruleIds: ["ffxiv-forsaken-enrage-check-missed"],
      source: "logs: clean at 1.06% or less, failed at 2.69%",
      status: "draft",
    },
    // ── P3 ──
    {
      mechanic: "Limit Cut", module: "ffxiv/dancingmad/limitcut", phase: "P3",
      endsPull: "Someone dead for the dashes, and their clone kills two or more others.",
      recoverable: "The dead player is raised during the dashes, or their clone kills at most one.",
      ruleIds: ["ffxiv-limitcut-dead-during-mechanic"],
      source: "recoverable half: user, 2026-11-25 (6GDBJ1WY8br7zCHk Pull 8). Logs: 1 of 3 pulls with a death there lived to 12:00",
      status: "draft",
    },
    {
      mechanic: "Black Hole, tether cleave", module: "ffxiv/dancingmad/blackhole", phase: "P3",
      endsPull: "One tether kills four or more.",
      ruleIds: ["ffxiv-blackhole-tether-cleaved-party"],
      source: "user, 2026-10-28 (BpAdkacQh63VCrRM Pull 13 10:51); two or three deaths untested",
      status: "confirmed",
    },
    {
      mechanic: "Black Hole, Earthquakes", module: "ffxiv/dancingmad/blackhole", phase: "P3",
      endsPull: "Two Earthquakes overlap (an Accretion or a Primordial Crust popped early).",
      ruleIds: ["ffxiv-blackhole-earthquake-during-vulnerability", "ffxiv-blackhole-crust-earthquake-overlap", "ffxiv-blackhole-crust-before-accretion"],
      source: "blackhole.ts; the third rule has no confirmed sample",
      status: "draft",
    },
    {
      mechanic: "Black Hole, any other death", module: "ffxiv/dancingmad/blackhole", phase: "P3",
      endsPull: "Any death with tethers still to take.",
      recoverable: "A death near the end of the tethers, raised before Stompies.",
      source: "not built. Logs, deaths 9:46-11:30: 0 of 4 pulls reached P5",
      status: "draft",
    },
    {
      mechanic: "Stompies", module: "ffxiv/dancingmad/stompies", phase: "P3",
      endsPull: "Someone is still dead at the first puddle drop (about 11:36) and their Stomp-a-Mole partner dies alone in the tower.",
      ruleIds: ["ffxiv-stompies-death-unresolvable"],
      source: "user, 2026-10-28 (BpAdkacQh63VCrRM Pull 4)",
      status: "confirmed",
    },
    {
      mechanic: "End of P3, after Stompies", module: "ffxiv/dancingmad/exdeath", phase: "P3",
      endsPull: "Four or more die.",
      recoverable: "One death (one such pull was a kill).",
      source: "not built. Logs, deaths 11:52-12:15: one 2 of 3 reached P5, four or more 0 of 3",
      status: "draft",
    },
    {
      mechanic: "P3 enrage (Meteor)", module: "ffxiv/dancingmad/exdeath", phase: "P3",
      endsPull: "Meteor goes off (about 12:10): the damage check was missed.",
      ruleIds: ["ffxiv-exdeath-meteor-enrage"],
      source: "user, 2026-10-24 (gTkMH91DWRmLbNCn Pull 11)",
      status: "confirmed",
    },
    // ── P4 ──
    {
      mechanic: "Kefka Says", module: "ffxiv/dancingmad/kefka-says", phase: "P4",
      endsPull: "Anyone dies with a donut still to go off.",
      recoverable: "The donut has already gone off and only circles are left; or a deliberate Damage Down reset after the body checks, with the HP check met.",
      ruleIds: ["ffxiv-kefka-says-death-unresolvable"],
      source: "user, 2026-11-25 (6GDBJ1WY8br7zCHk Pull 3) and 2026-10-28 (BpAdkacQh63VCrRM Pull 5); narrows the 2026-09-02 call that any death ends it",
      status: "confirmed",
    },
    {
      mechanic: "P4 HP check", module: "ffxiv/dancingmad/kefka-says", phase: "P4",
      endsPull: "Kefka is above 25% at the end of the phase (about 14:19).",
      source: "not built. phase1.ts: 28.2% and 26.7% both failed (BpAdkacQh63VCrRM Pulls 3 and 6)",
      status: "draft",
    },
    // ── P5 ──
    {
      mechanic: "Flood", module: "ffxiv/dancingmad/ultima-kefka", phase: "P5",
      endsPull: "One wave kills three or more.",
      ruleIds: ["ffxiv-uk-flood-group"],
      source: "logs",
      status: "draft",
    },
    {
      mechanic: "Maddening Orchestra", module: "ffxiv/dancingmad/ultima-kefka", phase: "P5",
      endsPull: "A tank lacks enmity, so Surprise Flare goes to someone else and detonates early on the party.",
      ruleIds: ["ffxiv-uk-orchestra-early-flare"],
      source: "user, 2026-11-25 (6GDBJ1WY8br7zCHk Pull 5 15:34: \"this is where the pull wiped\")",
      status: "confirmed",
    },
    {
      mechanic: "Celestriad towers", module: "ffxiv/dancingmad/ultima-kefka", phase: "P5",
      endsPull: "A tower is empty, or a lone soaker dies in it. The raid can play on, but not to a clear.",
      ruleIds: ["ffxiv-uk-tower-missed"],
      source: "user, 2026-10-28 (BpAdkacQh63VCrRM Pull 1 16:09). Logs: 3 of 4 such pulls ran on for over 60s, none to a kill",
      status: "confirmed",
    },
    {
      mechanic: "Catastrophic Choice", module: "ffxiv/dancingmad/ultima-kefka", phase: "P5",
      endsPull: "One Quake or Tornado kills three or more.",
      ruleIds: ["ffxiv-uk-choice-group"],
      source: "logs",
      status: "draft",
    },
    {
      mechanic: "Orchestra 2 and after", module: "ffxiv/dancingmad/ultima-kefka", phase: "P5",
      endsPull: "Four or more are dead.",
      recoverable: "One or two deaths, raised.",
      ruleIds: ["ffxiv-uk-collapse"],
      source: "logs, deaths 16:50-17:40: one 4 of 6 and two 1 of 1 lived to 18:20, two of them kills; four or more 0 of 2",
      status: "draft",
    },
    {
      mechanic: "Four dead at once in P5", module: "ffxiv/dancingmad/ultima-kefka", phase: "P5",
      endsPull: "Four players are down at the same moment.",
      ruleIds: ["ffxiv-uk-collapse"],
      source: "logs: no P5 pull with four dead recovered; the threshold is an open question in ultima-kefka.ts",
      status: "draft",
    },
    {
      mechanic: "Forsaken ground", module: "ffxiv/dancingmad/ultima-kefka", phase: "P5",
      endsPull: "Three or more touch the ground before Forsaken Null.",
      recoverable: "One or two, if the damage still suffices: they can't be raised.",
      ruleIds: ["ffxiv-uk-forsaken-ground"],
      source: "logs",
      status: "draft",
    },
    {
      mechanic: "Forsaken Null (enrage)", module: "ffxiv/dancingmad/ultima-kefka", phase: "P5",
      endsPull: "The cast completes (about 18:35).",
      ruleIds: ["ffxiv-uk-forsaken-null"],
      source: "logs: 5 pulls",
      status: "draft",
    },
    // ── any phase ──
    {
      mechanic: "Both healers dead", module: "ffxiv/common",
      endsPull: "Both healers are dead at once with no Red Mage or Summoner alive to raise them.",
      recoverable: "Both are raised again in turn.",
      ruleIds: ["ffxiv-healers-dead"],
      source: "user, 2026-10-14; exception 2026-11-25 (6GDBJ1WY8br7zCHk Pull 5 14:31)",
      status: "confirmed",
    },
  ],

  waitingSignals: [
    {
      mechanic: "Wave Cannon: late carrier clips a neighbour", module: "ffxiv/dancingmad/wave-cannon",
      signal: "A carrier still walking to their spot within 1s of the beam is at fault, though both read on their spots at the snapshot.",
      values: "At fault H2: 5.4, 5.2, 2.3, 0.2, 1.1 and 1.2y off at 2.0, 1.5, 1.0, 0.65, 0.3 and 0s before the hit. Victim OT: 0.1y throughout.",
      seen: [{ report: "BpAdkacQh63VCrRM", pull: 9, at: "0:44" }],
    },
    {
      mechanic: "Graven Image: overlap of two players near their spots", module: "ffxiv/dancingmad/graven-image",
      signal: "Two players overlap and each stands 1y or more closer to the other than their learned spots: both are named.",
      values: "Fatal 1.4y short; clean 0.5y short or less. The user called it tough and left it unruled.",
      seen: [{ report: "BpAdkacQh63VCrRM", pull: 11, at: "0:40" }],
    },
    {
      mechanic: "Graven Image: stack version", module: "ffxiv/dancingmad/graven-image",
      signal: "A player over 4y from their role's stack didn't join it.",
      values: "Trio spread about 2.4y; the absentee 9.3y. Coded, but the stack version was seen once.",
      seen: [{ report: "Q3GzJNZg64k1hLRm", pull: 5, at: "0:38" }],
    },
    {
      mechanic: "Tele-Trouncing: arrow reads off but was right", module: "ffxiv/dancingmad/phase1",
      signal: "An arrow just over the Major line that the VOD shows in place: a position sampling error.",
      values: "Reads about 2.4y off (line 1.95y), correct in the user's screenshot (M2). A confirmed Major reads 2.06y, so the line can't move.",
      seen: [{ report: "gTkMH91DWRmLbNCn", pull: 6, at: "2:40" }],
    },
    {
      mechanic: "Forsaken: two cones in one tower", module: "ffxiv/dancingmad/forsaken",
      signal: "Two cones land on two players at one tower: who was the bait?",
      values: "M2 and R2 each took one. The user couldn't tell on VOD.",
      seen: [{ report: "gTkMH91DWRmLbNCn", pull: 7, at: "4:21" }],
    },
    {
      mechanic: "Black Hole: untaken tether cleaves the party", module: "ffxiv/dancingmad/blackhole",
      signal: "A tether nobody took cleaves the group: named on the player who owed it.",
      values: "R2 took the wrong tether, then didn't walk the next one clear of H1. Coded, but on one pull.",
      seen: [{ report: "BpAdkacQh63VCrRM", pull: 13, at: "10:51" }],
    },
    {
      mechanic: "Black Hole: how many deaths make a cleave final", module: "ffxiv/dancingmad/blackhole",
      signal: "Deaths to one tether cleave, against whether the raid went on.",
      values: "Four deaths ended it (Pull 13); one death did not (gTkMH91DWRmLbNCn Pull 5). Two or three never seen.",
      seen: [{ report: "BpAdkacQh63VCrRM", pull: 13, at: "10:51" }],
    },
    {
      mechanic: "Limit Cut: standing too close to the centre", module: "ffxiv/dancingmad/limitcut",
      signal: "A player on the right angle but too far in for their dash.",
      values: "Clean 17.3y or more from the centre; failed 14.1y. Coded at 16.5y, on one failure.",
      seen: [{ report: "xXV3mdnZvFJ8czBP", pull: 1, at: "8:51" }],
    },
    {
      mechanic: "Shockwave: role stack markers", module: "ffxiv/dancingmad/exdeath",
      signal: "A healer off their role's stack marker overlaps the tanks.",
      values: "H2 5.5y from the OT against about 7.5y in a clean pull; three players took two hits. Doesn't separate from clean pulls yet. Seen once, PM8HY9nJ7kTR4tdQ Pull 19 (the ruling gives no time).",
      seen: [],
    },
    {
      mechanic: "Stompies: puddle baited too close to the centre", module: "ffxiv/dancingmad/stompies",
      signal: "Every own position within 1s of the first drop is under 3y from the centre.",
      values: "M1 0.6y at -0.7s, flagged, not VOD-reviewed. Clean players stand 6-10y out.",
      seen: [{ report: "qjCMx4bRfgNKwX9T", pull: 1, at: "11:40" }],
    },
    {
      mechanic: "Stompies: dead at the first drop", module: "ffxiv/dancingmad/stompies",
      signal: "A player dead at the first drop leaves their partner to soak a Stomp-a-Mole tower alone.",
      values: "Solo soak 149-271k (lethal), pairs 56-188k. Coded, on one pull (an OT).",
      seen: [{ report: "BpAdkacQh63VCrRM", pull: 4, at: "11:36" }],
      probe: "node tools/ffxiv/dancingmad/deaths.js <code>",
    },
    {
      mechanic: "Kefka Says: death after the donut", module: "ffxiv/dancingmad/kefka-says",
      signal: "A P4 death with no donut still to come costs nobody else and the pull goes on.",
      values: "Donut 13:48, death 13:52, the raid reached P5. BpAdkacQh63VCrRM Pull 3 has the same order (donut 13:48.8, death 13:53.7) but wiped later.",
      seen: [{ report: "6GDBJ1WY8br7zCHk", pull: 3, at: "13:52" }],
      probe: "node tools/ffxiv/dancingmad/p4-chaos.js <code>",
    },
  ],
};
