const fs = require("fs");
const path = require("path");

const rawPath = path.join(__dirname, "all_510_prospects.json");
const rawJson = JSON.parse(fs.readFileSync(rawPath, "utf8"));

// Position room metadata & verified Big Data Bowl 2027 findings across all 510 players
const POSITION_ROOMS = {
  TE: {
    id: "TE",
    label: "Tight Ends (TE)",
    short: "TE",
    weightSplit: 248,
    scoreLabel: "TETI Score (0–100)",
    outcomeLabel: "NFL YPRR",
    skip3ConePct: 56,
    skipFortyPct: 19,
    headlineStat: "TETI → NFL YPRR: r = +0.73 (vs -0.04 for 40-yd dash)",
    secondaryStat: "Shorts → Pads Braking: r = +0.68 | Weight → Blocking: r = -0.52",
    pillars: [
      { key: "in_exit_accel", label: "Cut-Exit Burst (IN Route)", unit: "yd/s²", min: 1.0, max: 3.0, step: 0.05, def: 2.35 },
      { key: "gn_bend_lat_a", label: "Catch-to-YAC Bend (Gauntlet)", unit: "yd/s²", min: 5.3, max: 7.4, step: 0.05, def: 6.80 },
      { key: "fl_upfield_max_s", label: "Upfield Finish (Flat Route)", unit: "yd/s", min: 7.2, max: 9.2, step: 0.05, def: 8.60 },
    ],
    quadrants: {
      topRight: "COMPLETE TE1s (Heavy + Explosive)",
      topLeft: "MOVE / SLOT WEAPONS (Light + Explosive)",
      botRight: "INLINE BLOCKERS (Heavy Anchor)",
      botLeft: "DRAFT RED FLAGS (Light + Low Burst)",
    },
    weightRange: [228, 276],
    spotlightNames: ["Oronde Gadsden", "Harold Fannin", "Gunnar Helm", "Tucker Kraft", "Mason Taylor", "Tip Reiman", "Blake Whiteheart", "A.J. Barner", "Darnell Washington", "Will Mallory"],
  },
  WR: {
    id: "WR",
    label: "Wide Receivers (WR)",
    short: "WR",
    weightSplit: 200,
    scoreLabel: "WR Transition Index (0–100)",
    outcomeLabel: "NFL YPRR",
    skip3ConePct: 70,
    skipFortyPct: 9,
    headlineStat: "Gauntlet Turn-Upfield → YPRR: r = +0.31* (matches NGS Final; 40-yd is -0.13)",
    secondaryStat: "70% skip 3-Cone — Puka Nacua skipped 40 & posted 8.75 yd/s² Gauntlet bend (3.26 YPRR!)",
    pillars: [
      { key: "gn_bend_lat_a", label: "Gauntlet Turn-Upfield Bend", unit: "yd/s²", min: 5.8, max: 8.8, step: 0.05, def: 7.45 },
      { key: "skill_peak_decel", label: "Route Braking Decel", unit: "yd/s²", min: 4.5, max: 8.5, step: 0.1, def: 6.90 },
      { key: "skill_peak_lat_a", label: "Peak Lateral Cut Force", unit: "yd/s²", min: 6.2, max: 9.0, step: 0.1, def: 7.60 },
    ],
    quadrants: {
      topRight: "ALPHA X RECEIVERS (Big + Explosive)",
      topLeft: "ELITE SEPARATORS / SLOT (Dynamic Cuts)",
      botRight: "CONTESTED-CATCH BIG BODIES",
      botLeft: "STRAIGHT-LINE / DEPTH WR",
    },
    weightRange: [165, 228],
    spotlightNames: ["Puka Nacua", "Jaxon Smith-Njigba", "Rome Odunze", "Jordan Addison", "Tank Dell", "Michael Wilson", "Marvin Mims", "Jaylin Noel", "Demario Douglas", "Chimere Dike"],
  },
  DL_EDGE: {
    id: "DL_EDGE",
    label: "Pass Rushers & D-Line (DE/DT/EDGE)",
    short: "DL/EDGE",
    weightSplit: 275,
    scoreLabel: "Pass-Rush Burst Index (0–100)",
    outcomeLabel: "NFL Sacks",
    skip3ConePct: 64,
    skipFortyPct: 20,
    headlineStat: "Interior DL Hoop Speed → Sacks: r = +0.58* | 1s Burst → Sacks: r = +0.51*",
    secondaryStat: "All DL/EDGE: Physics Index → NFL Get-Off r = -0.44* & In-Game Accel r = +0.47*",
    pillars: [
      { key: "hoop_bend_lat_a", label: "Run-the-Hoop Cornering Bend", unit: "yd/s²", min: 4.2, max: 7.5, step: 0.1, def: 6.10 },
      { key: "skill_burst_1s", label: "0–1s First-Step Burst", unit: "yd/s", min: 2.5, max: 4.5, step: 0.05, def: 3.70 },
      { key: "skill_peak_accel", label: "Peak Explosive Acceleration", unit: "yd/s²", min: 3.5, max: 6.5, step: 0.1, def: 5.10 },
    ],
    quadrants: {
      topRight: "DISRUPTIVE INTERIOR (3-Tech / DT)",
      topLeft: "ELITE EDGE BENDERS (DE / OLB)",
      botRight: "NOSE TACKLES / RUN STUFFERS",
      botLeft: "ROTATIONAL / POWER EDGE",
    },
    weightRange: [232, 345],
    spotlightNames: ["Will Anderson", "Jared Verse", "Byron Young", "Tuli Tuipulotu", "YaYa Diaby", "Jalyx Hunt", "Nic Scourton", "Brandon Dorlus", "Adetomiwa Adebawore"],
  },
  OL: {
    id: "OL",
    label: "Offensive Line (T / G / C)",
    short: "OL",
    weightSplit: 315,
    scoreLabel: "Mirror & Anchor Index (0–100)",
    outcomeLabel: "Pass-Pro Pressure %",
    skip3ConePct: 50,
    skipFortyPct: 21,
    headlineStat: "Combine Braking Decel → Lower Peak Pressure Prob (r = -0.23) | 100% Skill Tracked",
    secondaryStat: "Separates Agile Zone/Pass-Pro Linemen (Darnell Wright, Tate Ratledge, T.J. Bass) from Heavy Mauler Anchors",
    pillars: [
      { key: "ol_lat_a", label: "Pass-Pro Mirror Lateral Force", unit: "yd/s²", min: 2.2, max: 6.2, step: 0.1, def: 4.50 },
      { key: "ol_decel", label: "Mirror Stopping / Anchor Decel", unit: "yd/s²", min: 2.5, max: 6.5, step: 0.1, def: 4.90 },
      { key: "skill_burst_1s", label: "1s Pull / Kick-Slide Burst", unit: "yd/s", min: 2.2, max: 4.0, step: 0.05, def: 3.15 },
    ],
    quadrants: {
      topRight: "ELITE ANCHOR + MIRROR (Pro Bowl)",
      topLeft: "ATHLETIC ZONE / PULL SPECIALISTS",
      botRight: "HEAVY POWER MAULERS",
      botLeft: "DEVELOPMENTAL DEPTH OL",
    },
    weightRange: [290, 355],
    spotlightNames: ["Darnell Wright", "Joe Alt", "O'Cyrus Torrence", "Dominick Puni", "Tate Ratledge", "Zach Frazier", "T.J. Bass", "Dylan Fairchild", "Grey Zabel", "Aireontae Ersery"],
  },
  DB: {
    id: "DB",
    label: "Defensive Backs & Hybrids (CB / S / LB)",
    short: "DB",
    weightSplit: 198,
    scoreLabel: "Transition & Reaction Index (0–100)",
    outcomeLabel: "Snaps / Season",
    skip3ConePct: 80,
    skipFortyPct: 14,
    headlineStat: "80% of DBs Skip 3-Cone & 73% Skip Shuttle — 100% Have Backpedal/Transition Tracking!",
    secondaryStat: "Spots 'Slow-40' Pro Bowl Instinct Stars like Brian Branch (4.58s, 60 NGS → 70.3 Physics Index!)",
    pillars: [
      { key: "db_decel", label: "Backpedal Plant & Braking", unit: "yd/s²", min: 4.0, max: 8.5, step: 0.1, def: 6.60 },
      { key: "db_lat_a", label: "45° Break Lateral Burst", unit: "yd/s²", min: 5.5, max: 8.8, step: 0.1, def: 7.40 },
      { key: "db_turn_rate", label: "Hip-Flip Turn Rate", unit: "deg/s", min: 90, max: 260, step: 5, def: 175 },
    ],
    quadrants: {
      topRight: "PLAYMAKING SAFETIES / NICKELS",
      topLeft: "ELITE MIRROR CORNERS",
      botRight: "BOX SAFETIES / HYBRID LBs",
      botLeft: "STRAIGHT-LINE / ZONE CORNERS",
    },
    weightRange: [170, 236],
    spotlightNames: ["Brian Branch", "Quinyon Mitchell", "Mike Sainristil", "Malaki Starks", "Calen Bullock", "Jonas Sanker", "Jaylon Carlies", "Sione Vaki"],
  },
};

function normalizeRoom(p) {
  if (p.pos_group === "LB" || p.pos_group === "RB") return "DB"; // Combine DB-group hybrid converts (4 players)
  if (POSITION_ROOMS[p.pos_group]) return p.pos_group;
  return "DB";
}

function assignArchetype(room, wt, score) {
  const meta = POSITION_ROOMS[room];
  const heavy = (wt ?? meta.weightSplit) >= meta.weightSplit;
  const high = (score ?? 50) >= 52;
  if (room === "TE") {
    if (score == null) return "WR-Track Convert";
    if (heavy && high) return "Complete TE1";
    if (!heavy && high) return "Move / Slot Weapon";
    if (heavy && !high) return "Inline Blocker";
    return "Draft Red Flag / Dev";
  }
  if (room === "WR") {
    if (heavy && high) return "Alpha X Receiver";
    if (!heavy && high) return "Dynamic Separator / Slot";
    if (heavy && !high) return "Contested-Catch Big WR";
    return "Vertical / Depth WR";
  }
  if (room === "DL_EDGE") {
    if (heavy && high) return "Disruptive 3-Tech / DT";
    if (!heavy && high) return "Elite Edge Bender";
    if (heavy && !high) return "Run-Stuffing Nose / DT";
    return "Power / Rotational Edge";
  }
  if (room === "OL") {
    if (heavy && high) return "Pro-Bowl Anchor + Mirror";
    if (!heavy && high) return "Athletic Zone / Pull OL";
    if (heavy && !high) return "Heavy Power Mauler";
    return "Developmental Depth OL";
  }
  // DB / Hybrid
  if (heavy && high) return "Playmaking Safety / Nickel";
  if (!heavy && high) return "Elite Mirror Corner";
  if (heavy && !high) return "Box Safety / Hybrid LB";
  return "Zone / Straight-Line CB";
}

// Compute within-room reference stats (for custom 2027 simulator & percentiles)
function mean(arr) {
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}
function std(arr) {
  if (arr.length < 2) return 1;
  const m = mean(arr);
  return Math.sqrt(arr.reduce((acc, x) => acc + (x - m) ** 2, 0) / (arr.length - 1)) || 1;
}

const PROSPECTS = rawJson.prospects.map((p) => {
  const room = normalizeRoom(p);
  // Fill null physics_index (only 2 hybrid players out of 510) cleanly using 50 neutral fallback display
  const score = p.physics_index;
  const archetype = assignArchetype(room, p.combine_weight, score);
  const blockingGrade =
    room === "TE"
      ? Math.max(25, Math.min(98, Math.round(50 + ((p.combine_weight ?? 248) - 248) * 2.4)))
      : room === "OL"
      ? Math.max(25, Math.min(98, Math.round(50 + ((p.combine_weight ?? 315) - 315) * 1.1 + ((p.skill_peak_decel ?? 4.8) - 4.8) * 8)))
      : null;

  return {
    ...p,
    room,
    teti: room === "TE" ? score : null,
    physics_index: score,
    archetype,
    blocking_grade: blockingGrade,
    opted_out_forty: p.forty === null || p.forty === undefined,
    opted_out_agility: p.three_cone === null || p.three_cone === undefined,
    is_pro_bowl: (p.pro_bowl_original_ballot || 0) > 0,
    is_all_pro: (p.ap_all_pro_1st_team || 0) > 0 || (p.ap_all_pro_2nd_team || 0) > 0,
  };
});

// Precompute per-room stats (latest 2025 class baseline + full room distribution)
const ROOM_STATS = {};
for (const roomId of Object.keys(POSITION_ROOMS)) {
  const meta = POSITION_ROOMS[roomId];
  const allR = PROSPECTS.filter((p) => p.room === roomId);
  const r2025 = allR.filter((p) => p.draft_year === 2025);
  const refSet = r2025.length >= 10 ? r2025 : allR;
  ROOM_STATS[roomId] = { count: allR.length, pillars: {} };
  for (const pil of meta.pillars) {
    const valsRef = refSet.map((p) => p[pil.key]).filter((v) => v !== null && v !== undefined);
    const valsAll = allR.map((p) => p[pil.key]).filter((v) => v !== null && v !== undefined);
    const use = valsRef.length >= 6 ? valsRef : valsAll;
    ROOM_STATS[roomId].pillars[pil.key] = {
      mean: use.length ? mean(use) : pil.def,
      std: use.length >= 2 ? std(use) : 1.0,
    };
  }
}

const RESEARCH_BENCHMARKS = {
  total_prospects: PROSPECTS.length,
  rooms: Object.fromEntries(Object.entries(POSITION_ROOMS).map(([k, v]) => [k, { ...v, count: ROOM_STATS[k].count }])),
  overall_opt_out: {
    skip_three_cone_pct: Math.round((PROSPECTS.filter((p) => p.three_cone == null).length / PROSPECTS.length) * 100),
    skip_shuttle_pct: Math.round((PROSPECTS.filter((p) => p.short_shuttle == null).length / PROSPECTS.length) * 100),
    skip_forty_pct: Math.round((PROSPECTS.filter((p) => p.forty == null).length / PROSPECTS.length) * 100),
    skill_tracked_pct: Math.round((PROSPECTS.filter((p) => p.skill_n_drills != null).length / PROSPECTS.length) * 100),
  },
  key_discoveries: {
    te_teti_vs_yprr_r: 0.73,
    te_forty_vs_yprr_r: -0.04,
    te_shorts_to_pads_braking_r: 0.68,
    te_weight_vs_pressure_r: -0.52,
    wr_gauntlet_bend_vs_yprr_r: 0.31,
    wr_forty_vs_yprr_r: -0.13,
    idl_hoop_speed_vs_sacks_r: 0.58,
    idl_burst_1s_vs_sacks_r: 0.51,
    dl_physics_vs_get_off_r: -0.44,
    dl_physics_vs_game_accel_r: 0.47,
    ol_decel_vs_pressure_prob_r: -0.23,
    db_three_cone_opt_out_pct: 80,
  },
};

module.exports = {
  PROSPECTS,
  POSITION_ROOMS,
  ROOM_STATS,
  RESEARCH_BENCHMARKS,
  assignArchetype,
};
