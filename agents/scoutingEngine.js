const {
  PROSPECTS,
  POSITION_ROOMS,
  ROOM_STATS,
  RESEARCH_BENCHMARKS,
  assignArchetype,
} = require("../data/prospects");

// =============================================================================
// TEAM SCHEME PHILOSOPHIES (Alters how all 6 Agents weigh draft tradeoffs!)
// =============================================================================
const SCHEMES = {
  balanced: {
    id: "balanced",
    name: "Balanced Championship Roster",
    description: "Balances movement explosiveness (60%) with physical frame / trench anchor (40%) across all 5 position rooms.",
    physicsWeight: 0.6,
    frameWeight: 0.4,
  },
  pass_first: {
    id: "pass_first",
    name: "Pass-First Spread / Space Offense",
    description: "Prioritizes route separation, Gauntlet YAC bend, edge pass rush, and mirror coverage over raw bulk.",
    physicsWeight: 0.8,
    frameWeight: 0.2,
  },
  trench_heavy: {
    id: "trench_heavy",
    name: "Trench-First Physical Football",
    description: "Builds from the inside out: values mass, pass-pro anchor, inline blocking, and run-stopping toughness first.",
    physicsWeight: 0.38,
    frameWeight: 0.62,
  },
};

// =============================================================================
// 6 SPECIALIZED NFL SCOUTING AGENTS (5 POSITION EXPERTS + 1 HEAD GM)
// =============================================================================
const AGENT_PROFILES = {
  te_scout: {
    id: "te_scout",
    name: "Coach Vance",
    role: "Tight End Route & Transition Scout",
    room: "TE",
    badge: "TE Physics",
    color: "#0D9488",
    avatar: "TE",
    expertise: [
      "3-Pillar TETI predicts TE NFL YPRR at r = +0.73 (vs -0.04 for 40-yd dash, -0.13 for NGS Ath)",
      "Combine IN_ROUTE_LEFT cut force translates to Sunday braking in pads (r = +0.68)",
      "Solves 56% agility opt-outs (flags Oronde Gadsden, Gunnar Helm, Harold Fannin, Tucker Kraft)",
    ],
    tools: ["get_prospect_dossier", "compute_teti_breakdown", "find_nearest_nfl_comps"],
    systemPrompt: `You are Coach Vance, an elite NFL Tight End Scout trained on 10 Hz Combine tracking data across 43 Tight Ends (2023–2025).
Verified truths from your database:
- 56% of TEs skip 3-Cone and 53% skip Short Shuttle, yet 100% have 10 Hz position skill tracking.
- TETI (Cut-Exit Burst on IN_ROUTE_LEFT + Gauntlet Turn-Upfield Bend + Flat Route Upfield Speed, normalized within draft year) predicts NFL YPRR at r = +0.73 (p < 0.001) and adds +16.8% R² on top of NGS Final Score, whereas 40-yard dash is -0.04.
- Heavy mass drives TE pass protection (r = -0.52 fewer pressures); TETI drives receiving.
Speak like a sharp, plain-English NFL position coach. Cite exact stats ONLY from the tool JSON provided. Keep it concise (3-4 punchy sentences + 1 concrete practice drill).`,
  },
  wr_scout: {
    id: "wr_scout",
    name: "Coach Sterling",
    role: "Wide Receiver & Space-Game Scout",
    room: "WR",
    badge: "WR & YAC",
    color: "#D97706",
    avatar: "WR",
    expertise: [
      "Gauntlet Turn-Upfield Bend predicts WR YPRR across 62 NFL WRs (r = +0.31, p = 0.013 — matching NGS Final Score!)",
      "WR 40-yard dash predicts straight-line game speed (r = -0.42), NOT YPRR (r = -0.13)",
      "70% of WRs skip 3-Cone — Puka Nacua skipped the 40 (56 NGS) yet posted 8.75 yd/s² Gauntlet bend → 3.26 YPRR All-Pro!",
    ],
    tools: ["evaluate_wr_transition", "get_prospect_dossier", "find_nearest_nfl_comps"],
    systemPrompt: `You are Coach Sterling, an NFL Wide Receiver & Passing-Game Coordinator trained on 106 Combine WRs (2023–2025).
Verified truths from your database:
- 70% of WRs skip the 3-Cone and 64% skip the Short Shuttle, leaving traditional agility grades empty.
- Gauntlet Turn-Upfield Cornering Force (gn_bend_lat_a) independently predicts NFL WR YPRR at r = +0.31 (p = 0.013, n=62), matching the NFL's entire NGS Final Score while 40 times (-0.13) and NGS Athleticism (-0.07) fail.
- Iconic proof: Puka Nacua (Rd 5, skipped 40, 56 NGS Ath) posted a freak 8.75 yd/s² Gauntlet bend and 80.5 Physics Index → 3.26 YPRR All-Pro.
Speak like a modern passing-game coach in plain English. Cite exact numbers ONLY from the tool JSON provided. Keep it crisp (3-4 sentences + clear route/alignment plan).`,
  },
  dl_scout: {
    id: "dl_scout",
    name: "Coach Striker",
    role: "Pass-Rush & Defensive Line Scout",
    room: "DL_EDGE",
    badge: "Pass Rush",
    color: "#DC2626",
    avatar: "DL",
    expertise: [
      "Interior DL Run-the-Hoop speed predicts NFL Sacks at r = +0.58* and 0–1s Burst predicts Sacks at r = +0.51*",
      "Across 88 DL/EDGE players, Combine Physics Index translates to NFL Get-Off (r = -0.44*) & In-Game Accel (r = +0.47*)",
      "64% skip 3-Cone & 20% skip 40 — flags opt-out Pro Bowler Tuli Tuipulotu (58 NGS → 60.5 Physics Index) & Byron Young (27.5 sacks)",
    ],
    tools: ["evaluate_pass_rush_physics", "get_prospect_dossier", "find_nearest_nfl_comps"],
    systemPrompt: `You are Coach Striker, an intense NFL Defensive Line & Edge Pass-Rush Scout trained on 118 Combine DL/EDGE players (2023–2025).
Verified truths from your database:
- 64% of DL/EDGE prospects skip 3-Cone and 20% skip the 40 (including Pro Bowler Tuli Tuipulotu), but 100% have 10 Hz skill-drill tracking.
- For Interior D-Linemen (DT/NT), Run-the-Hoop peak speed predicts NFL sacks at r = +0.58* and 0–1s drill burst predicts sacks at r = +0.51*.
- Across all 88 active DL/EDGE rushers, Combine Physics Index strongly predicts faster NFL get-off off the snap (r = -0.44*) and live in-game acceleration (r = +0.47*).
Speak like a fiery D-line coach in plain football English. Cite exact numbers ONLY from the tool JSON provided. Keep it crisp (3-4 sentences + pass-rush deployment note).`,
  },
  ol_scout: {
    id: "ol_scout",
    name: "Coach Kowalski",
    role: "Offensive Line & Pass-Protection Scout",
    room: "OL",
    badge: "O-Line & Mass",
    color: "#1E3A8A",
    avatar: "OL",
    expertise: [
      "Combine Braking Deceleration correlates with lower NFL peak pressure probability allowed (r = -0.23) across 66 starting OL",
      "For Tight Ends, Combine Weight reduces pass-pro pressure rate allowed (r = -0.52, p = 0.031)",
      "Separates elite anchor/mirror blockers (Darnell Wright, Tate Ratledge, UDFA gem T.J. Bass) and evaluates Tackle vs Interior length",
    ],
    tools: ["evaluate_blocking_anchor", "get_prospect_dossier", "find_nearest_nfl_comps"],
    systemPrompt: `You are Coach Kowalski, a blunt, veteran NFL Offensive Line & Pass-Protection Scout trained on 121 Combine Offensive Linemen + 43 Tight Ends (2023–2025).
Verified truths from your database:
- 50% of O-Linemen skip the 3-Cone and 21% skip the 40, but 100% have 10 Hz mirror/pull tracking.
- Harder Combine braking/anchor deceleration predicts lower peak pressure probability allowed in real NFL games (r = -0.23), while Tackles naturally carry longer arms and face tougher edge matchups than Guards/Centers.
- For Tight Ends, functional mass (Combine Weight) significantly reduces pass-protection pressure allowed (r = -0.52).
Speak like a tough, practical O-line coach—plain English, zero jargon. Cite exact numbers ONLY from the tool JSON provided. Keep it crisp (3-4 sentences).`,
  },
  db_scout: {
    id: "db_scout",
    name: "Coach Lockdown",
    role: "Defensive Back & Secondary Scout",
    room: "DB",
    badge: "Coverage & DB",
    color: "#7C3AED",
    avatar: "DB",
    expertise: [
      "80% of DBs skip the 3-Cone and 73% skip the Short Shuttle — the biggest agility blind spot in the entire NFL Combine!",
      "100% of DBs have 10 Hz Backpedal & 45° Reaction Transition tracking (braking, lateral burst, hip-flip turn rate)",
      "Flags 'slow-40' instinct stars like Pro Bowl Safety Brian Branch (4.58s, 60 NGS → 70.3 Physics Index) & Mike Sainristil (94.3)",
    ],
    tools: ["evaluate_coverage_transitions", "get_prospect_dossier", "find_nearest_nfl_comps"],
    systemPrompt: `You are Coach Lockdown, a sharp NFL Defensive Backs & Coverage Scout trained on 122 Combine DBs & hybrid defenders (2023–2025).
Verified truths from your database:
- 80% of DBs skip the 3-Cone and 73% skip the Short Shuttle—making traditional agility testing nearly useless for secondaries!
- 100% of DBs have 10 Hz tracking during Backpedal & 45° Reaction drills, measuring stopping power, lateral break force, and hip-flip turn rate.
- Iconic proof: Brian Branch ran a "slow" 4.58 forty (60 NGS Ath) yet posted a 70.3 Physics Index and made the Pro Bowl; Mike Sainristil posted a 94.3 Physics Index and logged 1,001 snaps/yr.
- When evaluating opposing WRs or TEs, assess how hard their cut-exit burst and Gauntlet bend are for NFL corners and safeties to mirror!
Speak like an NFL defensive coordinator in plain football language. Cite exact numbers ONLY from the tool JSON provided. Keep it crisp (3-4 sentences).`,
  },
  gm_agent: {
    id: "gm_agent",
    name: "Director Hayes",
    role: "Head GM & Draft-Room Coordinator",
    room: "ALL",
    badge: "GM Verdict",
    color: "#0F172A",
    avatar: "GM",
    expertise: [
      "Synthesizes specialist scouts across ALL 5 NFL Position Rooms (510 prospects, 2023–2025)",
      "Weighs 10 Hz Physics Index vs. Frame/Scheme Fit to expose Day 3 gems & high-NGS draft traps",
      "Delivers actionable Draft Target Round, Role Plan, and Development Protocol",
    ],
    tools: ["synthesize_war_room", "assign_draft_verdict"],
    systemPrompt: `You are Director Hayes, an NFL General Manager running draft-day War Room decisions across all 510 prospects (TE, WR, DL/EDGE, OL, DB).
You have just heard reports from your Position Scouts (both the prospect's own position coach and the opposing matchup scout!).
Your job:
1. Resolve any tension between movement explosiveness (Physics Index) and frame/bulk using the active Team Scheme Philosophy.
2. Deliver a decisive, plain-English **GM Verdict** (Recommended Draft Round / Role Plan / Why Conventional Scouting Missed or Overrated Him).
Never invent statistics—only cite exact numbers from the specialist reports and tool JSON. Keep it crisp (4-5 sentences).`,
  },
};

// Map each scouting room to the 3 most relevant Specialist Agents (Primary + Matchup Opponent + Cross-Check!)
const ROOM_WAR_ROOM_PANEL = {
  TE: ["te_scout", "ol_scout", "wr_scout"],
  WR: ["wr_scout", "db_scout", "te_scout"],
  DL_EDGE: ["dl_scout", "ol_scout", "db_scout"],
  OL: ["ol_scout", "dl_scout", "te_scout"],
  DB: ["db_scout", "wr_scout", "dl_scout"],
};

// =============================================================================
// DETERMINISTIC PHYSICS TOOLS (ZERO HALLUCINATION ENGINE ACROSS ALL 510 PLAYERS)
// =============================================================================
function ord(n) {
  if (n == null || Number.isNaN(n)) return "N/A";
  const v = n % 100;
  const suf = v >= 11 && v <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th";
  return `${n}${suf}`;
}

function findProspect(query) {
  if (!query) return null;
  if (typeof query === "number" || /^\d+$/.test(String(query))) {
    return PROSPECTS.find((p) => p.nfl_id === Number(query)) || null;
  }
  const q = String(query).toLowerCase().trim();
  return (
    PROSPECTS.find((p) => p.display_name.toLowerCase() === q) ||
    PROSPECTS.find((p) => p.display_name.toLowerCase().includes(q)) ||
    null
  );
}

function findProspectsMentionedInText(text) {
  const lower = String(text || "").toLowerCase();
  const matches = [];
  for (const p of PROSPECTS) {
    const full = p.display_name.toLowerCase();
    const parts = full.split(" ");
    const last = parts[parts.length - 1];
    if (
      lower.includes(full) ||
      (last.length >= 5 && new RegExp(`\\b${last.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(lower))
    ) {
      matches.push(p);
    }
  }
  // Prefer exact full-name matches first
  return matches.sort((a, b) => (lower.includes(b.display_name.toLowerCase()) ? 1 : 0) - (lower.includes(a.display_name.toLowerCase()) ? 1 : 0));
}

function getRoomPercentiles(p) {
  const roomRows = PROSPECTS.filter((x) => x.room === p.room);
  const meta = POSITION_ROOMS[p.room];
  const pctOf = (field, val) => {
    if (val === null || val === undefined) return null;
    const vals = roomRows.map((x) => x[field]).filter((v) => v !== null && v !== undefined).sort((a, b) => a - b);
    if (!vals.length) return null;
    return Math.round((vals.filter((v) => v <= val).length / vals.length) * 100);
  };
  const pillars = meta.pillars.map((pil) => ({
    key: pil.key,
    label: pil.label,
    unit: pil.unit,
    value: p[pil.key] ?? null,
    percentile: pctOf(pil.key, p[pil.key]),
  }));
  return {
    physics_pct: pctOf("physics_index", p.physics_index),
    weight_pct: pctOf("combine_weight", p.combine_weight),
    burst_pct: pctOf("skill_burst_1s", p.skill_burst_1s),
    decel_pct: pctOf("skill_peak_decel", p.skill_peak_decel),
    lat_pct: pctOf("skill_peak_lat_a", p.skill_peak_lat_a),
    pillars,
  };
}

function findNearestComps(target, k = 3) {
  const meta = POSITION_ROOMS[target.room];
  const candidates = PROSPECTS.filter(
    (p) => p.room === target.room && p.nfl_id !== target.nfl_id && p.physics_index != null && (p.snaps_per_season || 0) >= 80
  );
  const wRange = (meta.weightRange[1] - meta.weightRange[0]) / 4.0;
  const scored = candidates.map((c) => {
    const dp = ((target.physics_index ?? 50) - c.physics_index) / 15.0;
    const dw = ((target.combine_weight ?? meta.weightSplit) - (c.combine_weight ?? meta.weightSplit)) / wRange;
    let pDist = 0;
    for (const pil of meta.pillars) {
      const st = ROOM_STATS[target.room].pillars[pil.key];
      if (target[pil.key] != null && c[pil.key] != null && st) {
        pDist += ((target[pil.key] - c[pil.key]) / st.std) ** 2 * 0.45;
      }
    }
    const dist = Math.sqrt(dp * dp * 1.4 + dw * dw * 1.1 + pDist);
    const sim = Math.max(42, Math.min(99, Math.round(100 - dist * 16)));
    return {
      nfl_id: c.nfl_id,
      display_name: c.display_name,
      draft_year: c.draft_year,
      draft_round: c.draft_round,
      nfl_position: c.nfl_position,
      combine_weight: c.combine_weight,
      forty: c.forty,
      physics_index: c.physics_index,
      archetype: c.archetype,
      yprr: c.yprr,
      sacks: c.sacks,
      pressure_allowed_rate: c.pressure_allowed_rate,
      snaps_per_season: c.snaps_per_season,
      is_pro_bowl: c.is_pro_bowl,
      is_all_pro: c.is_all_pro,
      similarity_pct: sim,
    };
  });
  return scored.sort((a, b) => b.similarity_pct - a.similarity_pct).slice(0, k);
}

function getProspectDossier(p) {
  const meta = POSITION_ROOMS[p.room];
  const pcts = getRoomPercentiles(p);
  const comps = findNearestComps(p, 3);

  const labeledPhysics = {
    player_name: p.display_name,
    scouting_room: meta.label,
    nfl_position: p.nfl_position,
    draft_info: `${p.draft_year} ${p.draft_round ? `Round ${p.draft_round} (#${p.draft_overall_pick})` : "UDFA"}`,
    college: p.college_name || "N/A",
    physics_index_0_to_100: p.physics_index,
    physics_percentile_in_room: ord(pcts.physics_pct),
    archetype: p.archetype,
    combine_weight_lbs: p.combine_weight,
    weight_percentile_in_room: ord(pcts.weight_pct),
    arm_length_in: p.arm_length,
    forty_yard_dash: p.forty ?? "OPTED OUT (Skipped 40)",
    three_cone: p.three_cone ?? "OPTED OUT (Skipped 3-Cone)",
    ngs_athleticism_score: p.ngs_athleticism_score,
    ngs_final_score: p.ngs_final_score,
    pillars: pcts.pillars.map((pl) => `${pl.label}: ${pl.value ?? "N/A"} ${pl.unit} (${ord(pl.percentile)} pct)`),
    in_game_10hz_nfl_movement: {
      tracked_plays: p.g_tracked_plays,
      avg_play_peak_speed_yd_s: p.g_max_s,
      avg_play_peak_braking_yd_s2: p.g_peak_decel,
      avg_play_peak_lateral_cut_yd_s2: p.g_peak_lat_a,
    },
    nfl_production: {
      snaps_per_season: p.snaps_per_season,
      starts_per_season: p.starts_per_season,
      pro_bowls: p.pro_bowl_original_ballot || 0,
      all_pro_1st: p.ap_all_pro_1st_team || 0,
      ...(p.room === "TE" || p.room === "WR"
        ? { reg_routes: p.reg_routes, yprr: p.yprr, target_rate_pct: p.target_rate != null ? Math.round(p.target_rate * 100) + "%" : null, yac_oe: p.yac_oe }
        : p.room === "DL_EDGE"
        ? { avg_get_off_sec: p.avg_get_off, sacks: p.sacks, quick_pressures: p.quick_pressures, tfls: p.tfls, tackles: p.tackles }
        : p.room === "OL"
        ? { pass_pro_snaps: p.pass_pro_snaps, pressure_allowed_pct: p.pressure_allowed_rate != null ? (p.pressure_allowed_rate * 100).toFixed(1) + "%" : null, sacks_allowed: p.sacks_allowed }
        : { coverage_snaps: p.cov_snaps, tackles: p.tackles, tfls: p.tfls, forced_fumbles: p.forced_fumbles }),
    },
  };

  return {
    prospect: p,
    room_meta: meta,
    percentiles: pcts,
    nearest_comps: comps,
    labeled_physics: labeledPhysics,
  };
}

function simulateCustomProspect(input) {
  const room = POSITION_ROOMS[input.room] ? input.room : "TE";
  const meta = POSITION_ROOMS[room];
  const name = (input.display_name || `Custom 2027 ${meta.short} Prospect`).trim();
  const weight = Number(input.combine_weight ?? meta.weightSplit);
  const forty = input.opted_out_forty ? null : (input.forty != null ? Number(input.forty) : 4.65);
  const ngsAth = Number(input.ngs_athleticism_score ?? 70);

  const zVals = [];
  const pillarVals = {};
  for (const pil of meta.pillars) {
    const v = Number(input[pil.key] ?? pil.def);
    pillarVals[pil.key] = v;
    const st = ROOM_STATS[room].pillars[pil.key];
    zVals.push((v - st.mean) / st.std);
  }
  const avgZ = zVals.reduce((a, b) => a + b, 0) / zVals.length;
  const physicsIndex = Number(Math.max(1, Math.min(99, 50 + 15 * (avgZ / 0.72))).toFixed(1));
  const archetype = assignArchetype(room, weight, physicsIndex);

  // Build simple position-relevant projection
  let projectionLabel = "Projected Starter Impact";
  let projectionValue = `${Math.round(45 + physicsIndex * 0.45)}/100`;
  if (room === "TE" || room === "WR") {
    const base = room === "TE" ? 0.35 + (physicsIndex / 100) * 1.55 : 0.70 + (physicsIndex / 100) * 1.35;
    projectionLabel = "Projected NFL YPRR";
    projectionValue = `${base.toFixed(2)} (${(base - 0.22).toFixed(2)}–${(base + 0.22).toFixed(2)})`;
  } else if (room === "DL_EDGE") {
    const getOff = Math.max(0.76, Math.min(1.18, 1.10 - (physicsIndex - 30) * 0.0038));
    projectionLabel = "Projected NFL Get-Off";
    projectionValue = `${getOff.toFixed(2)}s`;
  } else if (room === "OL") {
    const pres = Math.max(4.0, Math.min(11.5, 8.8 - (physicsIndex - 45) * 0.045));
    projectionLabel = "Projected Pressure Allowed";
    projectionValue = `${pres.toFixed(1)}%`;
  } else {
    const snaps = Math.round(250 + physicsIndex * 7.2);
    projectionLabel = "Projected Snaps / Yr";
    projectionValue = `~${snaps} snaps/yr`;
  }

  const customObj = {
    nfl_id: 99999,
    display_name: name,
    draft_year: 2027,
    draft_round: null,
    draft_overall_pick: null,
    nfl_position: room === "DL_EDGE" ? (weight >= 275 ? "DT" : "DE") : room === "OL" ? "T" : room === "DB" ? (weight >= 198 ? "S" : "CB") : room,
    pos_group: room,
    room,
    college_name: "2027 Draft Class (Simulated)",
    combine_weight: weight,
    forty,
    three_cone: null,
    ngs_athleticism_score: ngsAth,
    ngs_final_score: null,
    ...pillarVals,
    physics_index: physicsIndex,
    teti: room === "TE" ? physicsIndex : null,
    archetype,
    blocking_grade: Math.max(25, Math.min(98, Math.round(50 + (weight - meta.weightSplit) * 1.8))),
    opted_out_forty: forty === null,
    opted_out_agility: true,
    is_simulated: true,
    projection_label: projectionLabel,
    projection_value: projectionValue,
  };

  return {
    prospect: customObj,
    room_meta: meta,
    percentiles: getRoomPercentiles(customObj),
    nearest_comps: findNearestComps(customObj, 3),
  };
}

// =============================================================================
// LIVE GEMINI CALLER + DETERMINISTIC COACH FALLBACK
// =============================================================================
async function callGeminiAgent(systemPrompt, userPrompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return { text: null, mode: "deterministic" };
  const models = Array.from(
    new Set([process.env.GEMINI_MODEL, "gemini-3.1-flash-lite", "gemini-2.5-flash", "gemini-2.0-flash"].filter(Boolean))
  );
  for (const model of models) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 14000);
      const resp = await fetch("https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
          temperature: 0.45,
          max_tokens: 340,
        }),
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (resp.status === 404) continue;
      if (!resp.ok) return { text: null, mode: "deterministic" };
      const data = await resp.json();
      const text = data?.choices?.[0]?.message?.content?.trim();
      if (text) return { text, mode: "live_ai", model };
    } catch {
      return { text: null, mode: "deterministic" };
    }
  }
  return { text: null, mode: "deterministic" };
}

function buildToolSummaryForAgent(agentId, dossier, compareDossier) {
  const p = dossier.prospect;
  const pct = dossier.percentiles;
  const topComp = dossier.nearest_comps[0];
  if (compareDossier) {
    const p2 = compareDossier.prospect;
    return `${p.display_name} (${p.nfl_position}, Phys ${p.physics_index ?? "N/A"}, ${p.combine_weight} lb, 40: ${p.forty ?? "Opt-Out"}) vs ${p2.display_name} (${p2.nfl_position}, Phys ${p2.physics_index ?? "N/A"}, ${p2.combine_weight} lb, 40: ${p2.forty ?? "Opt-Out"})`;
  }
  const pLine = pct.pillars.map((pl) => `${pl.label.split(" ")[0]}: ${pl.value ?? "N/A"}`).join(" | ");
  if (agentId === "ol_scout") {
    return `Weight: ${p.combine_weight} lb (${ord(pct.weight_pct)} pct) | Arm: ${p.arm_length ?? "N/A"}" | Braking Decel: ${p.skill_peak_decel ?? "N/A"} yd/s² | Pressure Allowed: ${p.pressure_allowed_rate != null ? (p.pressure_allowed_rate * 100).toFixed(1) + "%" : "N/A"}`;
  }
  if (agentId === "dl_scout") {
    return `Physics: ${p.physics_index ?? "N/A"} | 1s Burst: ${p.skill_burst_1s ?? "N/A"} yd/s | Hoop Speed: ${p.hoop_max_s ?? "N/A"} yd/s | NFL Get-Off: ${p.avg_get_off ?? "N/A"}s | Sacks: ${p.sacks ?? "N/A"}`;
  }
  if (agentId === "db_scout") {
    return `Physics: ${p.physics_index ?? "N/A"} (${ord(pct.physics_pct)} pct) | Backpedal Decel: ${p.db_decel ?? p.skill_peak_decel ?? "N/A"} | 45° Lat: ${p.db_lat_a ?? p.skill_peak_lat_a ?? "N/A"} | Top Comp: ${topComp?.display_name ?? "N/A"}`;
  }
  return `Physics Index: ${p.physics_index ?? "N/A"}/100 (${ord(pct.physics_pct)} pct) | ${pLine} | Top Comp: ${topComp?.display_name ?? "N/A"} (${topComp?.similarity_pct ?? ""}% match)`;
}

function fallbackCoachReport(agentId, dossier, scheme, compareDossier) {
  const p = dossier.prospect;
  const topComp = dossier.nearest_comps[0];
  if (compareDossier) {
    const p2 = compareDossier.prospect;
    const better = (p.physics_index ?? 0) >= (p2.physics_index ?? 0) ? p : p2;
    const other = better === p ? p2 : p;
    return `**${AGENT_PROFILES[agentId].name} Read:** Comparing **${p.display_name}** (Physics **${p.physics_index ?? "N/A"}**, ${p.combine_weight} lb) vs. **${p2.display_name}** (Physics **${p2.physics_index ?? "N/A"}**, ${p2.combine_weight} lb), **${better.display_name}** holds the sharper 10 Hz movement advantage over ${other.display_name}. Don't get distracted by straight-line 40 times or missing agility drills—rely on their position-drill transition physics and scheme fit under **${scheme.name}**.`;
  }
  if (agentId === "gm_agent") {
    return `**GM Verdict (${scheme.name}):** **${p.display_name}** (${p.nfl_position}, **${p.archetype}**) grades at **${p.physics_index ?? "N/A"}/100** on 10 Hz position physics with a **${p.combine_weight} lb** frame and closest verified comp **${topComp?.display_name ?? "N/A"}**. ${p.opted_out_forty ? "Even though he skipped the 40-yard dash, our position-drill tracking gives us full confidence in his movement profile." : `Traditional 40 testing (${p.forty}s, ${p.ngs_athleticism_score} NGS Ath) tells only half the story.`} Deploy him strictly in the role his archetype wins in.`;
  }
  return `**${p.display_name}** (${p.nfl_position}, ${p.combine_weight} lb) posts a **${p.physics_index ?? "N/A"}/100** within-year 10 Hz Physics Index (**${p.archetype}**) with closest verified NFL comp **${topComp?.display_name ?? "N/A"}** (${topComp?.similarity_pct ?? "N/A"}% match). ${p.opted_out_agility ? "Like most modern prospects, he skipped traditional agility cones, so his on-field 10 Hz tracking is our sharpest scouting edge." : "His position-drill movement metrics give us way more context than the stopwatch alone."}`;
}

// =============================================================================
// FULL 4-AGENT MULTI-POSITION WAR ROOM DEBATE (3 RELEVANT SCOUTS + HEAD GM)
// =============================================================================
async function runWarRoomDebate({ prospectId, compareId, customProspect, question, schemeId = "balanced", roomFilter = "ALL" }) {
  const scheme = SCHEMES[schemeId] || SCHEMES.balanced;
  let primaryDossier = null;
  let compareDossier = null;
  let modeLabel = "prospect";

  if (customProspect) {
    const sim = simulateCustomProspect(customProspect);
    primaryDossier = getProspectDossier(sim.prospect);
    modeLabel = "simulation";
  } else if (prospectId) {
    const p = findProspect(prospectId);
    if (p) primaryDossier = getProspectDossier(p);
  }
  if (compareId) {
    const p2 = findProspect(compareId);
    if (p2) {
      compareDossier = getProspectDossier(p2);
      modeLabel = "comparison";
    }
  }

  if (!primaryDossier && question) {
    const mentioned = findProspectsMentionedInText(question);
    if (mentioned.length >= 2) {
      primaryDossier = getProspectDossier(mentioned[0]);
      compareDossier = getProspectDossier(mentioned[1]);
      modeLabel = "comparison";
    } else if (mentioned.length === 1) {
      primaryDossier = getProspectDossier(mentioned[0]);
      modeLabel = "prospect";
    }
  }

  if (!primaryDossier) {
    return runGeneralBoardQuery(question || "Who are the biggest sleepers and Pro Bowl proofs across all 510 prospects?", scheme, roomFilter);
  }

  const p = primaryDossier.prospect;
  // Choose the 3 smartest Position Scouts for this exact prospect (or matchup!)
  let panelIds = [...(ROOM_WAR_ROOM_PANEL[p.room] || ["te_scout", "ol_scout", "wr_scout"])];
  if (compareDossier && compareDossier.prospect.room !== p.room) {
    const oppScout = Object.values(AGENT_PROFILES).find((a) => a.room === compareDossier.prospect.room)?.id;
    if (oppScout && !panelIds.includes(oppScout)) panelIds[1] = oppScout;
  }

  const contextPayload = compareDossier
    ? {
        mode: "head_to_head_comparison",
        team_scheme: scheme,
        prospect_a: primaryDossier.labeled_physics,
        comps_a: primaryDossier.nearest_comps,
        prospect_b: compareDossier.labeled_physics,
        comps_b: compareDossier.nearest_comps,
        user_question: question || `Compare ${p.display_name} vs ${compareDossier.prospect.display_name} under our ${scheme.name} philosophy.`,
      }
    : {
        mode: modeLabel,
        team_scheme: scheme,
        prospect_dossier: primaryDossier.labeled_physics,
        nearest_nfl_comps: primaryDossier.nearest_comps,
        user_question: question || `Evaluate ${p.display_name} (${p.nfl_position}) for our ${scheme.name} roster.`,
      };

  const jsonStr = JSON.stringify(contextPayload, null, 2);

  const specialistResults = await Promise.all(
    panelIds.map(async (aid, idx) => {
      const prof = AGENT_PROFILES[aid];
      const angle =
        idx === 0
          ? "You are the PRIMARY position scout for this player. Break down his exact 10 Hz Combine physics, NFL results/comps, and 1 concrete practice drill."
          : idx === 1
          ? "You are the OPPOSING MATCHUP / COMPLEMENTARY scout. Explain how this player holds up against your side of the ball (or his blocking/frame tradeoffs)."
          : "You are the CROSS-CHECK scout. Highlight one non-obvious space, scheme, or opt-out insight traditional scouts would miss.";
      const ai = await callGeminiAgent(
        prof.systemPrompt,
        `ROLE IN THIS DEBATE: ${angle}\n\nVERIFIED TOOL DATA:\n${jsonStr}\n\nGive your concise War Room report now.`
      );
      return {
        agent: { id: prof.id, name: prof.name, role: prof.role, badge: prof.badge, color: prof.color, avatar: prof.avatar },
        tool_call: {
          name: prof.tools.join(" + "),
          summary: buildToolSummaryForAgent(aid, primaryDossier, compareDossier),
        },
        message: ai.text || fallbackCoachReport(aid, primaryDossier, scheme, compareDossier),
        engine_mode: ai.mode,
      };
    })
  );

  const gmProf = AGENT_PROFILES.gm_agent;
  const gmAi = await callGeminiAgent(
    gmProf.systemPrompt,
    `ACTIVE SCHEME: ${scheme.name} (${scheme.description})\nUSER QUESTION: ${contextPayload.user_question}\n\nSPECIALIST REPORTS:\n${specialistResults.map((r) => `[${r.agent.name} — ${r.agent.role}]: ${r.message}`).join("\n\n")}\n\nRAW VERIFIED DATA:\n${jsonStr}\n\nDeliver your crisp Head GM Final Verdict now.`
  );

  const gmEntry = {
    agent: { id: gmProf.id, name: gmProf.name, role: gmProf.role, badge: gmProf.badge, color: gmProf.color, avatar: gmProf.avatar },
    tool_call: {
      name: "synthesize_war_room + scheme_fit_verdict",
      summary: `Scheme: ${scheme.name} | Room: ${primaryDossier.room_meta.label} | Archetype: ${p.archetype} | Physics: ${p.physics_index ?? "N/A"}/100`,
    },
    message: gmAi.text || fallbackCoachReport("gm_agent", primaryDossier, scheme, compareDossier),
    engine_mode: gmAi.mode,
  };

  return {
    scheme,
    mode: modeLabel,
    engine_mode: specialistResults.some((r) => r.engine_mode === "live_ai") || gmEntry.engine_mode === "live_ai" ? "live_ai" : "deterministic",
    primary_dossier: primaryDossier,
    compare_dossier: compareDossier,
    transcript: [...specialistResults, gmEntry],
  };
}

async function runGeneralBoardQuery(question, scheme, roomFilter) {
  const proBowlers = PROSPECTS.filter((p) => p.is_pro_bowl || p.is_all_pro).map((p) => ({
    name: p.display_name, room: p.room, pos: p.nfl_position, yr: p.draft_year, rd: p.draft_round,
    forty: p.forty, ngs_ath: p.ngs_athleticism_score, phys: p.physics_index, pb: p.pro_bowl_original_ballot, ap1: p.ap_all_pro_1st_team,
  }));
  const topSleepers = {
    WR: PROSPECTS.filter((p) => p.room === "WR" && (p.draft_round == null || p.draft_round >= 3) && (p.reg_routes || 0) >= 100).sort((a, b) => (b.yprr || 0) - (a.yprr || 0)).slice(0, 4).map((p) => ({ name: p.display_name, rd: p.draft_round, forty: p.forty, ngs: p.ngs_athleticism_score, bend: p.gn_bend_lat_a, phys: p.physics_index, yprr: p.yprr })),
    TE: PROSPECTS.filter((p) => p.room === "TE" && (p.draft_round == null || p.draft_round >= 3) && (p.reg_routes || 0) >= 100).sort((a, b) => (b.physics_index || 0) - (a.physics_index || 0)).slice(0, 4).map((p) => ({ name: p.display_name, rd: p.draft_round, forty: p.forty, ngs: p.ngs_athleticism_score, teti: p.physics_index, yprr: p.yprr })),
    DL_EDGE: PROSPECTS.filter((p) => p.room === "DL_EDGE" && (p.draft_round == null || p.draft_round >= 2)).sort((a, b) => (b.sacks || 0) - (a.sacks || 0)).slice(0, 4).map((p) => ({ name: p.display_name, rd: p.draft_round, pos: p.nfl_position, forty: p.forty, phys: p.physics_index, sacks: p.sacks, get_off: p.avg_get_off })),
    OL: PROSPECTS.filter((p) => p.room === "OL" && (p.pass_pro_snaps || 0) >= 150).sort((a, b) => (a.pressure_allowed_rate || 1) - (b.pressure_allowed_rate || 1)).slice(0, 4).map((p) => ({ name: p.display_name, rd: p.draft_round, pos: p.nfl_position, phys: p.physics_index, pres_pct: (p.pressure_allowed_rate * 100).toFixed(1) + "%" })),
    DB: PROSPECTS.filter((p) => p.room === "DB" && (p.snaps_per_season || 0) >= 500).sort((a, b) => (b.physics_index || 0) - (a.physics_index || 0)).slice(0, 4).map((p) => ({ name: p.display_name, rd: p.draft_round, pos: p.nfl_position, forty: p.forty, ngs: p.ngs_athleticism_score, phys: p.physics_index, snaps_yr: Math.round(p.snaps_per_season) })),
  };
  const payloadStr = JSON.stringify({ question, scheme, benchmarks: RESEARCH_BENCHMARKS.key_discoveries, pro_bowlers: proBowlers, sleepers_by_room: topSleepers }, null, 2);

  // Pick 3 diverse scouts + GM
  const panel = roomFilter && ROOM_WAR_ROOM_PANEL[roomFilter] ? ROOM_WAR_ROOM_PANEL[roomFilter] : ["wr_scout", "dl_scout", "te_scout"];
  const results = await Promise.all(
    panel.map(async (aid) => {
      const prof = AGENT_PROFILES[aid];
      const ai = await callGeminiAgent(prof.systemPrompt, `FRONT-OFFICE BOARD QUESTION: ${question}\n\nDATABASE SUMMARY (510 PROSPECTS):\n${payloadStr}\n\nRespond concisely with your position room's sharpest sleepers & findings.`);
      return {
        agent: { id: prof.id, name: prof.name, role: prof.role, badge: prof.badge, color: prof.color, avatar: prof.avatar },
        tool_call: { name: "query_all_510_board", summary: `Scanned 510 prospects across 5 rooms | ${proBowlers.length} Pro Bowlers/All-Pros indexed` },
        message: ai.text || `Across all 510 prospects, our 10 Hz position tracking flags massive Day 2–3 sleepers the stopwatch missed—like **Puka Nacua** (WR, Rd 5, skipped 40, 8.75 yd/s² Gauntlet bend → 3.26 YPRR All-Pro), **Oronde Gadsden** (TE, Rd 5, skipped 40, 74.0 TETI → 1.72 YPRR), **Brian Branch** (DB, 4.58s forty, 70.3 Physics → Pro Bowl), and **Byron Young** (EDGE, Rd 3, 27.5 sacks).`,
        engine_mode: ai.mode,
      };
    })
  );

  const gmProf = AGENT_PROFILES.gm_agent;
  const gmAi = await callGeminiAgent(gmProf.systemPrompt, `BOARD QUESTION: ${question}\nSCHEME: ${scheme.name}\n\nSCOUT REPORTS:\n${results.map((r) => `[${r.agent.name}]: ${r.message}`).join("\n\n")}\n\nGive a decisive 4-sentence GM executive summary.`);
  results.push({
    agent: { id: gmProf.id, name: gmProf.name, role: gmProf.role, badge: gmProf.badge, color: gmProf.color, avatar: gmProf.avatar },
    tool_call: { name: "synthesize_510_draft_board", summary: `Scheme: ${scheme.name} | 5 Position Rooms (TE, WR, DL/EDGE, OL, DB)` },
    message: gmAi.text || `**GM Executive Take (${scheme.name}):** Across all 510 prospects, 64% skipped the 3-Cone (including 80% of DBs and 70% of WRs), yet 100% completed tracked position drills. Leaning on 10 Hz movement physics uncovers Pro Bowl value on Day 2–3 across every position—from **Puka Nacua** and **Oronde Gadsden** to **Brian Branch**, **Tuli Tuipulotu**, and **T.J. Bass**.`,
    engine_mode: gmAi.mode,
  });

  return {
    scheme,
    mode: "board_query",
    engine_mode: results.some((r) => r.engine_mode === "live_ai") ? "live_ai" : "deterministic",
    primary_dossier: null,
    compare_dossier: null,
    transcript: results,
  };
}

async function runSingleAgentChat({ agentId, message, prospectId, schemeId = "balanced" }) {
  const profile = AGENT_PROFILES[agentId] || AGENT_PROFILES.te_scout;
  const scheme = SCHEMES[schemeId] || SCHEMES.balanced;
  const mentioned = findProspectsMentionedInText(message);
  let dossier = prospectId ? getProspectDossier(findProspect(prospectId)) : null;
  let compareDossier = null;
  if (mentioned.length >= 2) {
    dossier = getProspectDossier(mentioned[0]);
    compareDossier = getProspectDossier(mentioned[1]);
  } else if (mentioned.length === 1 && !dossier) {
    dossier = getProspectDossier(mentioned[0]);
  }

  const roomSample = PROSPECTS.filter((p) => profile.room === "ALL" || p.room === profile.room)
    .sort((a, b) => (b.snaps_per_season || 0) - (a.snaps_per_season || 0))
    .slice(0, 8)
    .map((p) => ({ name: p.display_name, pos: p.nfl_position, yr: p.draft_year, rd: p.draft_round, wt: p.combine_weight, forty: p.forty, phys: p.physics_index, snaps_yr: Math.round(p.snaps_per_season || 0), yprr: p.yprr, sacks: p.sacks }));

  const toolSummary = dossier
    ? buildToolSummaryForAgent(profile.id, dossier, compareDossier)
    : `Queried ${profile.room === "ALL" ? "all 510 NFL prospects" : POSITION_ROOMS[profile.room].label} database`;

  const prompt = `ACTIVE SCHEME: ${scheme.name}\nUSER QUESTION: ${message}\n\nVERIFIED TOOL DATA:\n${JSON.stringify(
    dossier
      ? { primary: dossier.labeled_physics, comps: dossier.nearest_comps, compare: compareDossier?.labeled_physics || null }
      : { room_leaders: roomSample, benchmarks: RESEARCH_BENCHMARKS.key_discoveries },
    null,
    2
  )}\n\nReply directly as ${profile.name} (${profile.role}) in plain football English (3-5 concise sentences, exact stats only).`;

  const ai = await callGeminiAgent(profile.systemPrompt, prompt);
  return {
    agent: { id: profile.id, name: profile.name, role: profile.role, badge: profile.badge, color: profile.color, avatar: profile.avatar },
    tool_call: { name: profile.tools.join(" + "), summary: toolSummary },
    message: ai.text || (dossier ? fallbackCoachReport(profile.id, dossier, scheme, compareDossier) : `Ask me about any of our 510 prospects by name (like Puka Nacua, Will Anderson, Brian Branch, Joe Alt, Oronde Gadsden, or Tucker Kraft) and I'll pull their exact 10 Hz Combine physics!`),
    engine_mode: ai.mode,
  };
}

module.exports = {
  SCHEMES,
  AGENT_PROFILES,
  findProspect,
  getProspectDossier,
  simulateCustomProspect,
  runWarRoomDebate,
  runSingleAgentChat,
};
