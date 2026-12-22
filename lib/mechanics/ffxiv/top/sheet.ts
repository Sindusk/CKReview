// lib/mechanics/ffxiv/top/sheet.ts
//
// The Omega Protocol's fight sheet (contract: lib/mechanics/fight-sheet.ts):
// priorities, what ends a pull, and one-pull signals waiting for a second
// sighting. Written 2026-12-22 from the module headers, the rulings and the
// logs on disk; the module headers stay the authority on detection.
//
// Slots follow roles.ts: H1 the first healer by roster order, R1 physical
// ranged, R2 caster, MT the tank the boss opens on. For the user's static that
// is SGE H1, RDM R2, SAM or RPR M1, GNB MT, DRK OT, MNK M2, DNC R1, SCH H2.
// Two traps:
//   - The strat diagrams print "R1" on the caster's spot and "R2" on the
//     physical ranged's; here both are translated to the slots above.
//   - roles.ts can't split M1 from M2 in this fight (its Wave Cannon signal is
//     Dancing Mad's), so its M1/M2 flips between reports. M1 below is the melee
//     next to the caster in the conga, M2 the one next to R1.
//
// Counts in `source` ("N of M lived to T") are from the 18 TOP reports on disk
// (2026-12-22): pulls with exactly that many deaths in the window, Damage Down
// resets left out. Eleven of those reports are another static's and hold
// mostly pulls that got past P3, so early-phase counts are the user's group.

import type { FightSheet, Slot } from "@/lib/mechanics/fight-sheet";

/**
 * The static's one priority line (user, 2026-10-24). omega-reconfiguredd.ts
 * reads it for the monitor layout.
 */
export const TOP_CONGA: readonly Slot[] = ["H1", "R2", "M1", "MT", "OT", "M2", "R1", "H2"];

// The user's static: "BWE TOP Day 1, 2, 3, 4, 7, 11" and Day 5 (nbKLdq, with
// stand-ins on H1, MT and M2).
const STATIC = [
  "2qgaAkxVypGWv9CN", "LG64YVQy2KZbtpN8", "hjgk42MDf81arFVY", "KCX2qW4khczmZ9T1",
  "nbKLdqJkapxmNfzt", "WtGX1fYHyJMx3Pr7", "mndNDbvQzyW97qTj",
];

export const SHEET: FightSheet = {
  fight: "The Omega Protocol",

  priorities: [
    // ── P1 ──
    {
      mechanic: "Conga line (Pantokrator groups)", module: "ffxiv/top/pantokrator-conga", reports: STATIC,
      order: [...TOP_CONGA],
      rule: "Of the two players with the same In Line number, the one earlier in the line goes to one group and the later one to the other; whoever is on the wrong side for their pair flexes.",
      source: "user, 2026-10-24 (Day 2 Pull 11, order given by job); learned from the logs in every report of the static",
      status: "confirmed",
    },
    {
      mechanic: "Program Loop tethers", module: "ffxiv/top/pantokrator-conga", reports: STATIC,
      order: ["H2", "R1", "M2", "OT", "MT", "M1", "R2", "H1"],
      rule: "Scanning clockwise from north over the two cardinals without a tower, the earlier holder in this (reversed) line takes the first one.",
      source: "user, 2026-10-23 (Day 1 Pull 1 0:38) and 2026-11-02 (Day 5 Pull 16 0:56); fits 170 of 175 clean rounds",
      status: "confirmed",
    },
    {
      mechanic: "Program Loop tether hand-offs", module: "ffxiv/top/pantokrator-conga", reports: STATIC,
      order: ["H2", "R1", "M2", "OT", "MT", "M1", "R2", "H1"],
      rule: "The earlier new holder takes the earlier previous holder's tether. An untaken tether is the fault of who should take it, not of who still holds it.",
      source: "second sentence: user, 2026-10-23 (Day 1 Pull 7); the pairing is learned (247 of 254 clean hand-offs)",
      status: "draft",
    },
    {
      mechanic: "Program Loop towers", module: "ffxiv/top/pantokrator-conga", reports: STATIC,
      order: ["H2", "R1", "M2", "OT", "MT", "M1", "R2", "H1"],
      rule: "Scanning clockwise from north over the two tower cardinals, the earlier player in this (reversed) line takes the first tower.",
      source: "learned: 129/129, 200/201, 152/152 and 156/156 clean rounds; matches the user's calls of 2026-10-30 (Day 4 Pulls 17, 29, 40), but the user never stated the rule",
      status: "draft",
    },
    {
      mechanic: "Diffuse Wave Cannon", module: "ffxiv/top/omega", reports: STATIC,
      order: ["MT", "OT"],
      rule: "Both tanks stand farthest and take all the cones under their invulns; the first cone lands about 1:47.6 and an invuln pressed 0.5s before it is too late.",
      source: "logs from Day 3 on (on Day 1 the OT took them alone); the late-invuln call is the user's, 2026-10-28",
      status: "draft",
    },
    {
      mechanic: "Wave Cannon Kyrios spots", module: "ffxiv/top/pantokrator-conga", reports: STATIC,
      rule: "Each non-tank aims their line at their own bearing. Assignments unknown; the module learns each player's usual bearing per report.",
      source: "pantokrator-conga.ts applyWaveMover",
      status: "draft",
    },
    // ── P2 ──
    {
      mechanic: "Firewall groups", module: "ffxiv/top/omega-mf", reports: STATIC,
      rule: "Four players on each Omega, fixed by player. Which four go to M and which to F is unknown.",
      source: "omega-mf.ts DIGEST (from logs); swaps are not built",
      status: "draft",
    },
    {
      mechanic: "Party Synergy: sides of the eye", module: "ffxiv/top/synergy-order", reports: STATIC,
      order: [...TOP_CONGA],
      rule: "Of the two players with the same symbol, the earlier in the conga goes left of the eye's laser and the later right (facing the eye from the centre). If both start on one side, the one who belongs on the other flexes.",
      source: "user, 2026-10-24 (conga, Day 2 Pull 11) and 2026-10-28 (Day 3 Pull 5, M2 should have flexed left for R1)",
      status: "confirmed",
    },
    {
      mechanic: "Party Synergy: Mid Glitch spots", module: "ffxiv/top/omega-mf", reports: STATIC,
      rule: "From the eye outward the rows are cross, square, circle, triangle on both sides. Partners stand level with each other, about 11.5y off the laser: cross and triangle about 15y up or down the line, just past the intercardinals; square and circle about 4.5y.",
      source: "the user's diagram, 2026-11-01, and cheat sheet, 2026-10-28; clean players stand within about 4y",
      status: "confirmed",
    },
    {
      mechanic: "Party Synergy: Remote Glitch spots", module: "ffxiv/top/omega-mf", reports: STATIC,
      rule: "The left side keeps its order (cross nearest the eye, then square, circle, triangle). On the right side cross and triangle swap ends, so those pairs are on the two diagonals (11.5y off the laser, 15y along). Square and circle go out to the wall (about 18.4y off, 5y along).",
      source: "the user's diagram, 2026-11-01, and cheat sheet, 2026-10-28; clean cross/triangle pairs 102 of 102 on their own diagonal",
      status: "confirmed",
    },
    {
      mechanic: "Party Synergy: Spotlight stacks", module: "ffxiv/top/synergy-order", reports: STATIC,
      rule: "Each side stacks its own four. If both stack marks are on one side, the marked player nearer the eye and their same-symbol partner trade sides.",
      source: "the hand-drawn Party Synergy diagram in sampledata (2026-11-01); another static's logs fit 10 of 10; the user has not said it for this static",
      status: "draft",
    },
    {
      mechanic: "Limitless Synergy: Bladedance", module: "ffxiv/top/omega-mf", reports: STATIC,
      rule: "Each tank takes one tether and points the cone away from the middle; everyone else is under the boss.",
      source: "user, 2026-11-02 (Day 5 Pulls 9 and 22)",
      status: "confirmed",
    },
    {
      mechanic: "Limitless Synergy: Beyond Defense and Pile Pitch", module: "ffxiv/top/omega-mf", reports: STATIC,
      rule: "One tank takes Beyond Defense and then leaves the stack; the other tank brings Pile Pitch into the party, and all seven share it. Which tank does which is unknown.",
      source: "the sharing half: user, 2026-10-24 (Day 2 Pull 40); the rest from logs",
      status: "draft",
    },
    // ── P3 ──
    {
      mechanic: "Transition: Sniper spots", module: "ffxiv/top/omega-reconfiguredd", reports: STATIC,
      rule: "Four spreads and two two-player shares. Who goes north or south, and who flexes when both share marks land on one side, is unknown.",
      source: "omega-reconfiguredd.ts STRATEGY AGREEMENT (guides differ)",
      status: "draft",
    },
    {
      mechanic: "Hello World: rot hand-off", module: "ffxiv/top/omega-reconfiguredd",
      rule: "The player taking the rot walks to the holder; the holder stays still.",
      source: "user, 2026-10-30 (Day 4 Pull 38 6:17-6:25); 176 clean hand-offs, holder median 0.1y",
      status: "confirmed",
    },
    {
      mechanic: "Hello World: which same-colour tower", module: "ffxiv/top/omega-reconfiguredd", reports: STATIC,
      rule: "The two carriers of one colour take one tower each, and one flexes if both go to the same. Who has priority is unknown.",
      source: "user, 2026-11-06 (Day 7 Pull 2 5:53: M2 should have flexed to the other tower for H2) shows a flex exists, not its order",
      status: "draft",
    },
    {
      mechanic: "Hello World: fourth-cycle stacks", module: "ffxiv/top/omega-reconfiguredd", reports: STATIC,
      rule: "No fixed assignment: players look and fill the stacks.",
      source: "user, 2026-11-01 (Day 5 Pull 12: \"the strategy is to use eyes\")",
      status: "confirmed",
    },
    {
      mechanic: "Oversampled Wave Cannon: monitor priority", module: "ffxiv/top/omega-reconfiguredd", reports: STATIC,
      order: [...TOP_CONGA],
      rule: "The three monitor holders fill the holder spots in conga order, and the five others fill the free spots in conga order.",
      source: "derived from the logs, no contradiction over the 11 volleys of Days 7 and 11; the user's calls of 2026-11-06 (Day 7 Pull 17: OT 3rd free, M2 east, MT 2nd holder) fit it. Another static's 24 clean volleys fit too",
      status: "draft",
    },
    {
      mechanic: "Oversampled Wave Cannon: monitor spots", module: "ffxiv/top/omega-reconfiguredd", reports: STATIC,
      rule: "With the left side safe: free players 1-5 stand N, NW, west-north, west-south, S; holders 1-3 stand NE, SE, SW. Mirrored east-west when the right side is safe. Free spots in yalms from the centre (-1,-19) (-9,-11) (-18,-5) (-18,5) (-1,19); holders (10,-9) (10,9) (-10,10).",
      source: "the user's diagram (monitors.png, 2026-11-01) and the user's calls of 2026-11-06 (Day 7 Pull 17) and 2026-11-15 (Day 11 Pulls 1 and 13)",
      status: "confirmed",
    },
    // ── P4 ──
    {
      mechanic: "Blue Screen: protean slots and stack swap", module: "ffxiv/top/blue-screen",
      rule: "Four protean slots east and four west; each half stacks south-east or south-west. If both stack marks are on one half, its southernmost marked player crosses and the other half's southernmost crosses back.",
      source: "another static's logs (170 of 187 rounds); the user's static has no recorded P4 plan",
      status: "draft",
    },
    // ── P5: from omega_cheatsheet.png, never confirmed as this static's plan ──
    {
      mechanic: "Run: Dynamis Delta, first Worlds", module: "ffxiv/top/run-dynamis", reports: STATIC,
      rule: "With the boss west: Near World just south of centre, Distant World at the south wall. The two green-tether arm players bait Distant at the west wall and Near between it and the centre; the two green-tether fist players bait Near south-west and Distant at the south-east wall. Blue tethers bait nothing.",
      source: "omega_cheatsheet.png (supplied 2026-11-01)",
      status: "draft",
    },
    {
      mechanic: "Run: Dynamis Sigma, towers", module: "ffxiv/top/run-dynamis", reports: STATIC,
      rule: "By the sheet's waymark labels (which slot takes which label is unknown). Close tether, tower centres: 1 alone NNW, 2 alone NNE, A+3 west-south-west, D+4 east-south-east, B alone SSW, C alone SSE. Far tether, tower edges: 1+2 north, A alone west, D alone east, B+3 south-west, 4+C south-east.",
      source: "omega_cheatsheet.png (supplied 2026-11-01)",
      status: "draft",
    },
    {
      mechanic: "Run: Dynamis Sigma, second Worlds", module: "ffxiv/top/run-dynamis", reports: STATIC,
      rule: "Near World inside B (east), Distant World inside C (south). Bait 1 north wall and bait 4 south wall take Distant; baits 2 and 3 take Near at the east wall; the two arm baiters go to the north-west and north-east walls.",
      source: "omega_cheatsheet.png (supplied 2026-11-01)",
      status: "draft",
    },
    {
      mechanic: "Run: Dynamis Omega, both World sets", module: "ffxiv/top/run-dynamis", reports: STATIC,
      rule: "First set, east side cleaved by the monitor: Near World west inside D, Distant World south inside C, baits 1 north and 4 south for Distant, 2 and 3 at the west wall for Near, monitor soakers north-east and south-east. Second set, boss north: Near World south, Distant World west, baits 1 west and 4 east for Distant, 2 and 3 at the south wall for Near, the two Blaster tethers north-west and north-east.",
      source: "omega_cheatsheet.png (supplied 2026-11-01)",
      status: "draft",
    },
    // ── P6 ──
    {
      mechanic: "Alpha Omega: spreads and Wild Charge", module: "ffxiv/top/alpha-omega",
      rule: "Wave Cannon spreads: tanks and healers on cardinals, DPS on intercardinals. Wild Charge stacks south with both tanks in front.",
      source: "alpha-omega.ts (another static's logs; its header says the user confirmed the NAUR strats, with no date)",
      status: "draft",
    },
    {
      mechanic: "Alpha Omega: Magic Number limit breaks", module: "ffxiv/top/alpha-omega",
      rule: "Tank LB3, then healer LB3, twice. Which tank and healer go first is unknown.",
      source: "alpha-omega.ts DIGEST",
      status: "draft",
    },
  ],

  wipeConditions: [
    // ── P1 ──
    {
      mechanic: "Program Loop", module: "ffxiv/top/omega", phase: "P1",
      endsPull: "A player dies with a tower or tether of theirs still to come, even if raised.",
      recoverable: "A death after the player's last duty (round 4, about 0:56).",
      ruleIds: ["ffxiv-top1-collapse"],
      source: "user, 2026-11-02 (Day 5 Pulls 4 and 7). Logs: 3 of 13 pulls with one death lived to 3:10, all of those deaths at 0:56-0:57",
      status: "confirmed",
    },
    {
      mechanic: "Program Loop towers", module: "ffxiv/top/omega", phase: "P1",
      endsPull: "A tower is left empty (Obliteration).",
      ruleIds: ["ffxiv-top1-tower"],
      source: "logs: 39 pulls cut there, none lasted 60s more",
      status: "draft",
    },
    {
      mechanic: "Pantokrator, sets 1-3", module: "ffxiv/top/omega", phase: "P1",
      endsPull: "A player dead before set 4 leaves their group a body short, and a later set kills someone.",
      recoverable: "They die at set 4 itself, are raised in time, or the short sets kill nobody.",
      ruleIds: ["ffxiv-top1-line"],
      source: "user, 2026-10-28 (Day 3 Pulls 2, 4, 7, 11, 31, 47) and 2026-10-30 (Day 4 Pulls 21, 25). Logs, one death: 8 of 33 lived to 3:10 before set 4, 9 of 29 at set 4",
      status: "confirmed",
    },
    {
      mechanic: "Pantokrator groups", module: "ffxiv/top/omega", phase: "P1",
      endsPull: "Both players of an In Line number are in the same group at set 1.",
      ruleIds: ["ffxiv-top1-line"],
      source: "user, 2026-10-23 (Day 1 Pull 3 1:21: \"not resolvable\")",
      status: "confirmed",
    },
    {
      mechanic: "Diffuse Wave Cannon", module: "ffxiv/top/omega", phase: "P1",
      endsPull: "A tank takes the cones without an invuln, dies, and the next cones kill three or more.",
      recoverable: "One tank dies and the other holds the remaining cones.",
      ruleIds: ["ffxiv-top1-diffuse"],
      source: "logs: 5 pulls cut there, none reached P2's Party Synergy",
      status: "draft",
    },
    {
      mechanic: "Wave Cannon Kyrios", module: "ffxiv/top/omega", phase: "P1",
      endsPull: "Two or more players die in the final volley.",
      recoverable: "One death, raised before Party Synergy.",
      source: "not built. Logs, deaths 1:46-2:06: one death 7 of 18 lived to 3:10; two or more 0 of 49",
      status: "draft",
    },
    {
      mechanic: "Atomic Ray (enrage)", module: "ffxiv/top/omega", phase: "P1",
      endsPull: "Omega is still up at about 2:08.",
      ruleIds: ["ffxiv-top1-enrage"],
      source: "logs: 6 pulls, all over within 6s",
      status: "draft",
    },
    // ── P2 ──
    {
      mechanic: "Party Synergy, up to the Fire", module: "ffxiv/top/omega-mf", phase: "P2",
      endsPull: "Anyone is dead at the Fire: to the clones, to anything before it, or to the eye's laser on the Fire.",
      ruleIds: ["ffxiv-top2-synergy"],
      source: "user, 2026-10-28 (Day 3 Pull 46) and 2026-11-06 (Day 7 Pulls 8 and 9). Logs: 0 of 29 pulls with a death from 2:20 to 2:53 lived to 4:45",
      status: "confirmed",
    },
    {
      mechanic: "Party Synergy, the Fire", module: "ffxiv/top/omega-mf", phase: "P2",
      endsPull: "The Fire kills two or more (a glitch pair out of range).",
      ruleIds: ["ffxiv-top2-synergy"],
      source: "user, 2026-10-30 (Day 4 Pull 10). None of that shape cleared P2; some played on to Limitless Synergy",
      status: "confirmed",
    },
    {
      mechanic: "Spotlight stacks", module: "ffxiv/top/omega-mf", phase: "P2",
      endsPull: "Three or more die to the stacks.",
      ruleIds: ["ffxiv-top2-synergy"],
      source: "logs: 0 of 72 pulls with any death from 2:53 to 3:10 (Fire or Spotlight) lived to 4:45, including 2 with only two dead",
      status: "draft",
    },
    {
      mechanic: "Bladedance", module: "ffxiv/top/omega-mf", phase: "P2",
      endsPull: "A tank cone through the party kills three or more, the cone tank counted when the party was at fault.",
      recoverable: "One or two deaths, raised before the P3 transition.",
      ruleIds: ["ffxiv-top2-bladedance"],
      source: "user, 2026-11-02 (Day 5 Pull 22). Logs, deaths 3:35-3:52: one or two dead 3 of 15 lived to 5:00, three or more 0 of 6",
      status: "confirmed",
    },
    {
      mechanic: "Beyond Defense", module: "ffxiv/top/omega-mf", phase: "P2",
      endsPull: "It kills three or more.",
      recoverable: "One death.",
      ruleIds: ["ffxiv-top2-beyond-defense"],
      source: "logs, deaths 3:52-4:05 (with Pile Pitch): one death 5 of 8 lived to 5:00, one of them the kill; two or more 0 of 4",
      status: "draft",
    },
    {
      mechanic: "Pile Pitch", module: "ffxiv/top/omega-mf", phase: "P2",
      endsPull: "Two or more die to it.",
      recoverable: "One death, raised before the P3 transition.",
      source: "not built as a cutoff; same log counts as Beyond Defense",
      status: "draft",
    },
    {
      mechanic: "Laser Shower (enrage)", module: "ffxiv/top/omega-mf", phase: "P2",
      endsPull: "Either Omega is still up at about 4:36.",
      ruleIds: ["ffxiv-top2-enrage"],
      source: "logs: 1 pull",
      status: "draft",
    },
    // ── P3 ──
    {
      mechanic: "Transition into Hello World", module: "ffxiv/top/omega-reconfiguredd", phase: "P3",
      endsPull: "Anyone is still dead when Hello World hands out its duties, 3s after the cast (about 5:11), or dies to its raidwide.",
      recoverable: "Dead in the rings, arms or cannons but raised before the duties land.",
      ruleIds: ["ffxiv-top3-transition"],
      source: "user, 2026-10-24 (Day 2 Pull 48). Logs, transition deaths: one 5 of 8 lived to 7:00, two or more 0 of 14",
      status: "confirmed",
    },
    {
      mechanic: "Hello World penalties", module: "ffxiv/top/omega-reconfiguredd", phase: "P3",
      endsPull: "An empty tower, an uncleansed defect, a tether that times out, or a missed stack or defamation requirement.",
      ruleIds: ["ffxiv-top3-hello-world"],
      source: "logs: 9 pulls cut on a tower or defect, none lasted 15s more",
      status: "draft",
    },
    {
      mechanic: "Hello World stacks", module: "ffxiv/top/omega-reconfiguredd", phase: "P3",
      endsPull: "The owner of a stack takes it alone and dies.",
      ruleIds: ["ffxiv-top3-hello-world"],
      source: "user, 2026-11-15 (Day 11 Pull 12 5:57)",
      status: "confirmed",
    },
    {
      mechanic: "Hello World rots", module: "ffxiv/top/omega-reconfiguredd", phase: "P3",
      endsPull: "One player holds two rots at once.",
      ruleIds: ["ffxiv-top3-hello-world"],
      source: "user, 2026-11-15 (Day 11 Pull 28 5:56)",
      status: "confirmed",
    },
    {
      mechanic: "Hello World, any other death", module: "ffxiv/top/omega-reconfiguredd", phase: "P3",
      endsPull: "Any death from the first duties to the last towers (about 5:11-6:35), whatever killed them.",
      source: "not built. Logs: 0 of 22 pulls with a death there lived to 7:20, 3 of them with a single death. The user said it of one rot-clip death (Day 7 Pull 15); omega-reconfiguredd.ts keeps that as one case",
      status: "draft",
    },
    {
      mechanic: "Critical Error", module: "ffxiv/top/omega-reconfiguredd", phase: "P3",
      endsPull: "A leftover defamation or a missing body when it resolves.",
      source: "not built: never failed on disk",
      status: "draft",
    },
    {
      mechanic: "Oversampled Wave Cannon (monitors)", module: "ffxiv/top/omega-reconfiguredd", phase: "P3",
      endsPull: "Two or more die to the cannons.",
      recoverable: "One death: raised, and the phase still passes.",
      source: "not built as a cutoff. Logs, deaths 7:16-7:30: one 8 of 15 reached P5's time (8:40), two 1 of 7, three 0 of 3",
      status: "draft",
    },
    {
      mechanic: "Ion Efflux (enrage)", module: "ffxiv/top/omega-reconfiguredd", phase: "P3",
      endsPull: "Omega is still up at about 7:38.",
      ruleIds: ["ffxiv-top3-enrage"],
      source: "logs: 3 pulls, all over within 5s",
      status: "draft",
    },
    // ── P4 ──
    {
      mechanic: "Wave Repeater rings", module: "ffxiv/top/blue-screen", phase: "P4",
      endsPull: "The dead player was marked for the coming stacks, so both lines hit the other group.",
      recoverable: "One unmarked death.",
      source: "not built as a cutoff. blue-screen.ts: three pulls lost one player to a ring and passed; marked deaths killed four each time",
      status: "draft",
    },
    {
      mechanic: "Proteans, afterimages and stacks", module: "ffxiv/top/blue-screen", phase: "P4",
      endsPull: "One moment kills three or more, or three are dead at once.",
      ruleIds: ["ffxiv-top4-wave-cannon", "ffxiv-top4-collapse"],
      source: "logs: no pull with three dead passed Blue Screen; one death 3 of 5 lived to 8:50, two or more 0 of 20",
      status: "draft",
    },
    {
      mechanic: "Blue Screen (HP check)", module: "ffxiv/top/blue-screen", phase: "P4",
      endsPull: "Omega is at 20% or more when Blue Screen resolves (about 8:29).",
      ruleIds: ["ffxiv-top4-blue-screen"],
      source: "logs: passes at 12.5-19.7%, fails at 20.5% and up",
      status: "draft",
    },
    // ── P5 ──
    {
      mechanic: "Hello, World chains", module: "ffxiv/top/run-dynamis", phase: "P5",
      endsPull: "A second player stands in a World circle, or a World holder dies before it resolves.",
      ruleIds: ["ffxiv-top5-hello-world"],
      source: "logs: 19 pulls cut there, none lasted 60s more",
      status: "draft",
    },
    {
      mechanic: "Delta and Omega tethers (Patch)", module: "ffxiv/top/run-dynamis", phase: "P5",
      endsPull: "A tether runs out, or a tethered player dies.",
      ruleIds: ["ffxiv-top5-patch"],
      source: "logs: 8 pulls cut there, all over within 10s",
      status: "draft",
    },
    {
      mechanic: "Delta Rocket Punches", module: "ffxiv/top/run-dynamis", phase: "P5",
      endsPull: "A fist pair of the same colour meets (Unmitigated Explosion).",
      ruleIds: ["ffxiv-top5-fist"],
      source: "logs: 2 pulls, all eight hit",
      status: "draft",
    },
    {
      mechanic: "Delta, any death", module: "ffxiv/top/run-dynamis", phase: "P5",
      endsPull: "Any death before Sigma.",
      source: "not built. Logs, deaths 8:35-9:40: 1 of 12 pulls lived to 10:20 (one death, 8:59)",
      status: "draft",
    },
    {
      mechanic: "Sigma towers", module: "ffxiv/top/run-dynamis", phase: "P5",
      endsPull: "A tower is left empty.",
      ruleIds: ["ffxiv-top5-tower"],
      source: "logs: 3 pulls. Deaths anywhere in Sigma: 1 of 12 pulls lived to 12:00",
      status: "draft",
    },
    {
      mechanic: "Dynamis stacks", module: "ffxiv/top/run-dynamis", phase: "P5",
      endsPull: "Someone is under three stacks after the fourth World set.",
      ruleIds: ["ffxiv-top5-dynamis"],
      source: "logs: 1 pull, which also failed the HP check",
      status: "draft",
    },
    {
      mechanic: "Run raidwides", module: "ffxiv/top/run-dynamis", phase: "P5",
      endsPull: "One kills three or more.",
      ruleIds: ["ffxiv-top5-raidwide"],
      source: "logs: 2 pulls",
      status: "draft",
    },
    {
      mechanic: "Blind Faith (HP check)", module: "ffxiv/top/run-dynamis", phase: "P5",
      endsPull: "Omega-M is at 20% or more when it resolves (about 13:27).",
      ruleIds: ["ffxiv-top5-blind-faith"],
      source: "logs: passes at 13.3-19.4%, one fail at 30.2%",
      status: "draft",
    },
    // ── P6 ──
    {
      mechanic: "Alpha Omega, any death", module: "ffxiv/top/alpha-omega", phase: "P6",
      endsPull: "Any death: Brilliant Dynamis and that player's limit break refund go with it.",
      recoverable: "A tank who dies to Magic Number after using their tank LB3.",
      ruleIds: ["ffxiv-top6-death"],
      source: "a player in the fights (alpha-omega.ts). Logs: 7 of 8 pulls ended on it; the kill's deaths came at Magic Number, 18:02",
      status: "draft",
    },
    {
      mechanic: "Magic Number", module: "ffxiv/top/alpha-omega", phase: "P6",
      endsPull: "The aura runs out without a healer LB3 (5s after it lands).",
      ruleIds: ["ffxiv-top6-magic-number"],
      source: "logs: cleared 2.3-3.4s after landing, failed at 6.0-6.2s",
      status: "draft",
    },
    // ── any phase ──
    {
      mechanic: "Both healers dead", module: "ffxiv/common",
      endsPull: "Both healers are dead at once with no Red Mage or Summoner alive to raise them.",
      recoverable: "A Red Mage or Summoner is in the party (this static has one), or both are raised in turn.",
      ruleIds: ["ffxiv-healers-dead"],
      source: "user, 2026-10-14 and 2026-11-25",
      status: "confirmed",
    },
  ],

  waitingSignals: [
    {
      mechanic: "Party Synergy: which glitch partner was late", module: "ffxiv/top/omega-mf",
      signal: "The late partner's last position sample before the Fire is 10y or more from their Fire spot.",
      values: "At fault: M2 10y+ off at -3.7s (Pull 10) and -2.2s (Pull 18). Counter-case: Day 3 Pull 5 it names H1 alone (-6.1s) where the user said MT more. Partner R1 had no sample from -5s (Pull 10).",
      seen: [
        { report: "KCX2qW4khczmZ9T1", pull: 10, at: "2:53" },
        { report: "KCX2qW4khczmZ9T1", pull: 18, at: "2:53" },
      ],
      probe: "node tools/ffxiv/top/omega-mf-probes.js movers <code>",
    },
    {
      mechanic: "Party Synergy: glitch pair both near their spots", module: "ffxiv/top/omega-mf",
      signal: "Of two partners each about 2.4y off, the one at fault moved more in the last 0.5s.",
      values: "At fault H1 2.5y off, moved 2.0y; partner OT 2.3y off, moved 0.6y.",
      seen: [{ report: "nbKLdqJkapxmNfzt", pull: 19, at: "2:54" }],
      probe: "node tools/ffxiv/top/omega-mf-geom.js pairs <code>",
    },
    {
      mechanic: "Party Synergy: Fire overlap with no clean players", module: "ffxiv/top/synergy-order",
      signal: "With no clean player to learn the frame from, the member who moved toward the other from the side they stood on is at fault.",
      values: "Ruled: R2 7.3y toward (partner 0.0y), M1 4.0y toward (partner 0.9y). Unreviewed: Day 3 Pull 34, OT 3.8y toward (partner -1.4y).",
      seen: [{ report: "KCX2qW4khczmZ9T1", pull: 8, at: "2:54" }],
      probe: "node tools/ffxiv/top/top-probes.js fire-spots <code>",
    },
    {
      mechanic: "Spotlight: who swapped wrongly", module: "ffxiv/top/synergy-order",
      signal: "After the knockback the log doesn't place the stacks, so a majority read of the sides can name the wrong marked player.",
      values: "The user named M2; the majority read names R1. Both stay named.",
      seen: [{ report: "hjgk42MDf81arFVY", pull: 32, at: "3:04" }],
    },
    {
      mechanic: "Bladedance: tank walked into the wall", module: "ffxiv/top/omega-mf",
      signal: "The tank dies with no killing blow as their own cone resolves.",
      values: "Failure: a silent death (OT). The other 14 cone-tank deaths in 8 reports carry the Bladedance blow. Coded, but on one pull.",
      seen: [{ report: "nbKLdqJkapxmNfzt", pull: 22, at: "3:42" }],
      probe: "node tools/ffxiv/top/omega-mf-limitless.js blade <code>",
    },
    {
      mechanic: "Sagittarius Arrow: who baited it", module: "ffxiv/top/omega-mf",
      signal: "The Arrow cast carries its line's position and facing, but no marker or tether names a baiter.",
      values: "No separating value. The user called it a team failure, so the error is player-less.",
      seen: [{ report: "WtGX1fYHyJMx3Pr7", pull: 28, at: "3:42" }],
      probe: "node tools/ffxiv/top/omega-mf-arrow.js <code>",
    },
    {
      mechanic: "Pantokrator: aimed player's lone line is fallout", module: "ffxiv/top/omega",
      signal: "When a carrier of the set brought their missile into the stack, the aimed player alone in their line is not at fault.",
      values: "R2 on the wrong side from the start; H2's lone line dropped. Coded, but on one pull.",
      seen: [{ report: "nbKLdqJkapxmNfzt", pull: 8, at: "1:21" }],
      probe: "node tools/ffxiv/top/omega-missile-share.js <code>",
    },
    {
      mechanic: "Hello World: two players in one tower", module: "ffxiv/top/omega-reconfiguredd",
      signal: "Both carriers of a colour in one tower: the one who left the empty tower's side is at fault.",
      values: "The user leaned to R2 (left the south tower's spot), MT right. The only shared tower on disk.",
      seen: [{ report: "mndNDbvQzyW97qTj", pull: 22, at: "6:38" }],
    },
    {
      mechanic: "Hello World: rot clip on a new holder", module: "ffxiv/top/omega-reconfiguredd",
      signal: "The carrier walked into the new holder before the expiry, so the carrier is at fault, not the victim the module names.",
      values: "Gap 8.3y to 5.2y over the last 3s, closed by the carrier (R2). No other clip in 17 reports shows it.",
      seen: [{ report: "WtGX1fYHyJMx3Pr7", pull: 15, at: "6:25" }],
      probe: "node tools/ffxiv/top/omega-reconfigured-clipmove.js <code>",
    },
    {
      mechanic: "Hello World: rot taken outside a hand-off", module: "ffxiv/top/omega-reconfiguredd",
      signal: "Whoever walked further over the last 3s caused the contact.",
      values: "At fault H2 10.2y, MT 7.3y. A swap contact (Day 11 Pull 3 5:31, M1 and R2) could not be split on VOD. Coded, but on one pull.",
      seen: [{ report: "KCX2qW4khczmZ9T1", pull: 38, at: "6:25" }],
      probe: "node tools/ffxiv/top/omega-reconfigured-probes.js stray <code>",
    },
    {
      mechanic: "Hello World: Remote tether never broken", module: "ffxiv/top/omega-reconfiguredd",
      signal: "A Remote pair (MT and R2) still tethered well after the clean break time, before deaths hide the timeout.",
      values: "Unbroken 6.7s after the cast; clean breaks at +1.1 to +3.5s. The timeout rule needs both partners alive, so nobody is named.",
      seen: [{ report: "KCX2qW4khczmZ9T1", pull: 35, at: "5:43" }],
    },
    {
      mechanic: "Transition: arm deaths after a ring death", module: "ffxiv/top/omega-reconfiguredd",
      signal: "Arm deaths after someone already died to a ring may be fallout, not each player's own error.",
      values: "H2 and R1 died to arms 12s after M2's ring death. Against it: Day 4 Pull 38, H2 died to an arm with nobody dead before.",
      seen: [{ report: "KCX2qW4khczmZ9T1", pull: 11, at: "5:01" }],
    },
    {
      mechanic: "Monitors: holder too far south", module: "ffxiv/top/omega-reconfiguredd",
      signal: "The holder nearest the south-east holder spot stands south of it, so their cannon misses the players it was meant for.",
      values: "Clean -5.3y to +0.2y (49 volleys); failed +1.5y to +1.8y (OT twice, MT once, unreviewed). Facing isn't logged. The other two holder spots overlap (clean to +2.3y).",
      seen: [
        { report: "mndNDbvQzyW97qTj", pull: 1, at: "7:25" },
        { report: "mndNDbvQzyW97qTj", pull: 13, at: "7:23" },
      ],
      probe: "node tools/ffxiv/top/omega-reconfigured-holderspots.js <code>",
    },
    {
      mechanic: "Delta monitors: aimed the wrong way", module: "ffxiv/top/run-dynamis",
      signal: "A Local player hit twice plus a hit on a non-Local: the Loading (blue monitor) holder aimed wrong.",
      values: "Clean: four hits, one per Local (7 volleys). Failure: H2 and R2 hit twice, M1 the holder. Same shape, not VOD-checked, in three pulls of another static. Coded on one VOD pull.",
      seen: [{ report: "mndNDbvQzyW97qTj", pull: 24, at: "9:52" }],
      probe: "node tools/ffxiv/top/delta-mon.js <code>",
    },
  ],
};
