const state = {
  prospects: [],
  rooms: {},
  agents: [],
  schemes: [],
  benchmarks: null,
  selectedScheme: "balanced",
  matrixRoom: "TE",
  selectedMatrixId: 58370,
  lastSimPayload: null,
  liveAi: false,
};

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatBold(text) {
  return esc(text)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\n/g, "<br/>");
}

function ordinal(n) {
  if (n == null || Number.isNaN(n)) return "N/A";
  const v = n % 100;
  const suf = v >= 11 && v <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th";
  return `${n}${suf}`;
}

async function safeJson(res) {
  const txt = await res.text();
  try {
    return JSON.parse(txt);
  } catch {
    throw new Error(`HTTP ${res.status}: ${txt.slice(0, 140)}`);
  }
}

function archetypePillClass(arch) {
  const a = String(arch || "").toLowerCase();
  if (a.includes("complete") || a.includes("alpha") || a.includes("pro-bowl") || a.includes("disruptive") || a.includes("playmaking")) return "pill-teal";
  if (a.includes("weapon") || a.includes("separator") || a.includes("bender") || a.includes("athletic") || a.includes("mirror")) return "pill-amber";
  if (a.includes("blocker") || a.includes("mauler") || a.includes("nose") || a.includes("box") || a.includes("contested")) return "pill-navy";
  return "pill-coral";
}

function findIdByName(name) {
  const m = state.prospects.find((p) => p.display_name.toLowerCase() === name.toLowerCase());
  return m ? m.nfl_id : null;
}

async function init() {
  const res = await fetch("/api/prospects");
  const data = await safeJson(res);
  state.prospects = data.prospects;
  state.rooms = data.rooms;
  state.agents = data.agents;
  state.schemes = data.schemes;
  state.benchmarks = data.benchmarks;
  state.liveAi = data.live_ai_available;

  const pill = document.getElementById("aiModePill");
  if (state.liveAi) {
    pill.textContent = `Live AI Scouts • ${state.prospects.length} Players`;
    pill.classList.add("live");
  } else {
    pill.textContent = `Physics Engine • ${state.prospects.length} Players`;
  }

  const schemeSel = document.getElementById("globalScheme");
  schemeSel.innerHTML = state.schemes.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join("");
  schemeSel.addEventListener("change", () => {
    state.selectedScheme = schemeSel.value;
    runSimulationPreview();
  });

  renderAgentRosterMini();
  renderBlueprintTab();
  bindTabs();
  bindWarRoomEvents();
  bindMatrixEvents();
  bindLabEvents();

  populateWarRoomDropdowns();
  renderMatrixKpis();
  renderMatrix();
  loadDossier(state.selectedMatrixId);
  buildLabSlidersForRoom("TE");
}

function bindTabs() {
  document.querySelectorAll(".tab").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });
}

function switchTab(tabId) {
  document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("active", b.dataset.tab === tabId));
  document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${tabId}`));
  if (tabId === "matrix") renderMatrix();
}

function renderAgentRosterMini() {
  const el = document.getElementById("agentRosterMini");
  el.innerHTML = state.agents
    .map(
      (a) => `
      <div class="roster-item">
        <div class="avatar-badge" style="background:${a.color}">${esc(a.avatar)}</div>
        <div>
          <strong>${esc(a.name)}</strong>
          <div class="muted" style="font-size:10.8px">${esc(a.badge)}</div>
        </div>
      </div>`
    )
    .join("");
}

// =============================================================================
// TAB 1: WAR ROOM (ALL 510 PROSPECTS + SEARCH + AUTO-MATCH SCOUTS)
// =============================================================================
function populateWarRoomDropdowns(preferredId = null) {
  const room = document.getElementById("wrRoomFilter").value;
  const q = document.getElementById("wrSearch").value.toLowerCase().trim();

  let list = state.prospects.filter((p) => (room === "ALL" ? true : p.room === room));
  if (q) {
    list = list.filter(
      (p) =>
        p.display_name.toLowerCase().includes(q) ||
        String(p.nfl_position || "").toLowerCase().includes(q) ||
        String(p.college_name || "").toLowerCase().includes(q)
    );
  }
  list.sort((a, b) => (b.snaps_per_season || 0) - (a.snaps_per_season || 0));

  const formatOpt = (p) => {
    const rd = p.draft_round ? `Rd ${p.draft_round}` : "UDFA";
    const star = p.is_all_pro ? "★AP " : p.is_pro_bowl ? "★PB " : "";
    const phys = p.physics_index != null ? `Phys ${p.physics_index}` : "Phys N/A";
    const f = p.forty ? `${p.forty}s` : "No 40";
    return `<option value="${p.nfl_id}">${star}${esc(p.display_name)} [${p.nfl_position}] (${p.draft_year} ${rd} • ${phys} • ${f})</option>`;
  };

  const selA = document.getElementById("wrProspectA");
  const selB = document.getElementById("wrProspectB");
  const prevA = preferredId || selA.value;
  selA.innerHTML = list.length ? list.map(formatOpt).join("") : `<option value="">No matching prospects</option>`;

  // Keep compare list across all players in same room (or all 510 if ALL)
  const cmpList = state.prospects
    .filter((p) => (room === "ALL" ? true : p.room === room))
    .sort((a, b) => (b.snaps_per_season || 0) - (a.snaps_per_season || 0));
  selB.innerHTML = `<option value="">— Single Prospect Evaluation —</option>` + cmpList.map(formatOpt).join("");

  if (prevA && list.some((p) => String(p.nfl_id) === String(prevA))) {
    selA.value = String(prevA);
  } else if (list.length) {
    selA.value = String(list[0].nfl_id);
  }
}

function bindWarRoomEvents() {
  document.getElementById("wrRoomFilter").addEventListener("change", () => populateWarRoomDropdowns());
  document.getElementById("wrSearch").addEventListener("input", () => populateWarRoomDropdowns());

  document.getElementById("btnRunDebate").addEventListener("click", () => {
    const idA = document.getElementById("wrProspectA").value;
    const idB = document.getElementById("wrProspectB").value;
    if (!idA) return;
    triggerWarRoomDebate({ prospectId: idA, compareId: idB || null });
  });

  document.querySelectorAll(".preset-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const k = chip.dataset.preset;
      document.getElementById("wrRoomFilter").value = "ALL";
      document.getElementById("wrSearch").value = "";
      populateWarRoomDropdowns();
      const selA = document.getElementById("wrProspectA");
      const selB = document.getElementById("wrProspectB");

      if (k === "puka") {
        const id = findIdByName("Puka Nacua");
        selA.value = String(id); selB.value = "";
        triggerWarRoomDebate({ prospectId: id, question: "Puka Nacua fell to Round 5 with a 56 NGS score and skipped the 40. How did our 10 Hz Gauntlet bend flag an All-Pro?" });
      } else if (k === "gadsden") {
        const id = findIdByName("Oronde Gadsden");
        selA.value = String(id); selB.value = "";
        triggerWarRoomDebate({ prospectId: id, question: "Oronde Gadsden skipped the 40, 3-cone, and shuttle. Why is he our #1 TETI hidden gem?" });
      } else if (k === "anderson_verse") {
        const id1 = findIdByName("Will Anderson"), id2 = findIdByName("Jared Verse");
        selA.value = String(id1); selB.value = String(id2);
        triggerWarRoomDebate({ prospectId: id1, compareId: id2, question: "Compare All-Pro Will Anderson vs 2x Pro Bowler Jared Verse using 10 Hz pass-rush physics." });
      } else if (k === "branch") {
        const id = findIdByName("Brian Branch");
        selA.value = String(id); selB.value = "";
        triggerWarRoomDebate({ prospectId: id, question: "Brian Branch ran a 4.58 forty with a 60 NGS score. How did 10 Hz transition tracking spot a Pro Bowl DB?" });
      } else if (k === "helm_reiman") {
        const id1 = findIdByName("Gunnar Helm"), id2 = findIdByName("Tip Reiman");
        selA.value = String(id1); selB.value = String(id2);
        triggerWarRoomDebate({ prospectId: id1, compareId: id2, question: "Compare slow-40 sleeper Gunnar Helm (4.84s, 56 NGS) against track-star blocker Tip Reiman (4.64s, 88 NGS)." });
      } else if (k === "bass") {
        const id = findIdByName("T.J. Bass");
        selA.value = String(id); selB.value = "";
        triggerWarRoomDebate({ prospectId: id, question: "T.J. Bass went undrafted yet posted a 66.9 Physics Index and just 5.0% pressure allowed. Break down his O-Line profile." });
      } else if (k === "board") {
        selB.value = "";
        triggerWarRoomDebate({ question: "Across all 510 prospects in all 5 rooms, who are the biggest Day 3 sleepers and Pro Bowl proofs of 10 Hz Combine tracking?" });
      }
    });
  });

  document.getElementById("chatForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const input = document.getElementById("chatInput");
    const msg = input.value.trim();
    if (!msg) return;
    input.value = "";
    const target = document.getElementById("chatTarget").value;
    if (target === "all") {
      await triggerWarRoomDebate({ question: msg, roomFilter: document.getElementById("wrRoomFilter").value });
    } else {
      await triggerSingleChat(target, msg);
    }
  });
}

async function triggerWarRoomDebate(payload) {
  const feed = document.getElementById("transcriptFeed");
  const title = document.getElementById("transcriptTitle");
  const sub = document.getElementById("transcriptSub");
  const badge = document.getElementById("transcriptBadge");
  const banner = document.getElementById("warroomBanner");
  const btn = document.getElementById("btnRunDebate");

  btn.disabled = true;
  badge.textContent = "Scouts Evaluating...";
  badge.className = "pill-amber";
  feed.innerHTML = `<div class="loading-box">Pulling 10 Hz physics across 510 prospects &amp; convening Position Scouts + Head GM...</div>`;

  try {
    const res = await fetch("/api/warroom/debate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, schemeId: state.selectedScheme }),
    });
    const data = await safeJson(res);
    if (!res.ok) throw new Error(data.error || "Request failed");

    if (data.primary_dossier && data.compare_dossier) {
      title.textContent = `Head-to-Head Debate: ${data.primary_dossier.prospect.display_name} vs. ${data.compare_dossier.prospect.display_name}`;
    } else if (data.primary_dossier) {
      title.textContent = `Scouting War Room: ${data.primary_dossier.prospect.display_name} (${data.primary_dossier.prospect.nfl_position})`;
    } else {
      title.textContent = "Full 510-Prospect Front-Office Roundtable";
    }
    sub.textContent = `Scheme: ${data.scheme.name}${payload.question ? " • " + payload.question : ""}`;
    badge.textContent = data.engine_mode === "live_ai" ? "Live AI Synthesis" : "Physics Engine Synthesis";
    badge.className = data.engine_mode === "live_ai" ? "pill-teal" : "pill-navy";

    if (data.primary_dossier) {
      const p = data.primary_dossier.prospect;
      const keyStat =
        p.room === "TE" || p.room === "WR"
          ? { lbl: p.is_simulated ? "Proj YPRR" : "NFL YPRR", val: p.yprr ?? p.projection_value ?? "N/A" }
          : p.room === "DL_EDGE"
          ? { lbl: "Sacks / Get-Off", val: p.sacks != null ? `${p.sacks} / ${p.avg_get_off ?? "-"}s` : p.projection_value ?? "N/A" }
          : p.room === "OL"
          ? { lbl: "Pressure %", val: p.pressure_allowed_rate != null ? (p.pressure_allowed_rate * 100).toFixed(1) + "%" : p.projection_value ?? "N/A" }
          : { lbl: "Snaps / Yr", val: p.snaps_per_season != null ? Math.round(p.snaps_per_season) : p.projection_value ?? "N/A" };

      banner.classList.remove("hidden");
      banner.innerHTML = `
        <div>
          <span class="${archetypePillClass(p.archetype)}">${esc(p.archetype)}</span>
          ${p.is_all_pro ? `<span class="pill-gold" style="margin-left:5px">All-Pro</span>` : p.is_pro_bowl ? `<span class="pill-gold" style="margin-left:5px">Pro Bowl</span>` : ""}
          <strong style="margin-left:8px; font-size:16px">${esc(p.display_name)}</strong>
          <span class="muted small" style="margin-left:6px">${p.nfl_position} • ${p.draft_year} ${p.draft_round ? "Rd " + p.draft_round : p.is_simulated ? "Simulated" : "UDFA"}</span>
        </div>
        <div class="strip-metrics">
          <div class="strip-stat"><span>Physics Index</span><strong>${p.physics_index ?? "N/A"}</strong></div>
          <div class="strip-stat"><span>Weight</span><strong>${p.combine_weight} lb</strong></div>
          <div class="strip-stat"><span>40-Yard</span><strong>${p.forty ? p.forty + "s" : "Opt-Out"}</strong></div>
          <div class="strip-stat"><span>${esc(keyStat.lbl)}</span><strong>${esc(keyStat.val)}</strong></div>
        </div>
      `;
    } else {
      banner.classList.add("hidden");
    }

    feed.innerHTML = data.transcript.map(renderAgentMessageHtml).join("");
  } catch (err) {
    feed.innerHTML = `<div class="empty-state"><p style="color:#dc2626">Error: ${esc(err.message)}</p></div>`;
    badge.textContent = "Error";
    badge.className = "pill-coral";
  } finally {
    btn.disabled = false;
  }
}

async function triggerSingleChat(agentId, message) {
  const feed = document.getElementById("transcriptFeed");
  const badge = document.getElementById("transcriptBadge");
  if (feed.querySelector(".empty-state")) feed.innerHTML = "";

  feed.insertAdjacentHTML("beforeend", `<div class="agent-msg user-msg"><div class="msg-body"><strong>You:</strong> ${esc(message)}</div></div>`);
  const loaderId = "loader_" + Date.now();
  feed.insertAdjacentHTML("beforeend", `<div id="${loaderId}" class="loading-box" style="padding:14px">Scout is querying 510-player database...</div>`);
  feed.scrollTop = feed.scrollHeight;
  badge.textContent = "Thinking...";

  try {
    const res = await fetch("/api/warroom/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ agentId, message, prospectId: null, schemeId: state.selectedScheme }),
    });
    const data = await safeJson(res);
    document.getElementById(loaderId)?.remove();
    if (!res.ok) throw new Error(data.error || "Chat failed");
    feed.insertAdjacentHTML("beforeend", renderAgentMessageHtml(data));
    badge.textContent = data.engine_mode === "live_ai" ? "Live AI Reply" : "Physics Scout Reply";
    badge.className = "pill-teal";
    feed.scrollTop = feed.scrollHeight;
  } catch (err) {
    document.getElementById(loaderId)?.remove();
    feed.insertAdjacentHTML("beforeend", `<div class="agent-msg" style="border-left-color:#dc2626">Error: ${esc(err.message)}</div>`);
  }
}

function renderAgentMessageHtml(entry) {
  const a = entry.agent;
  const isGm = a.id === "gm_agent";
  return `
    <div class="agent-msg ${isGm ? "gm" : ""}" style="border-left-color:${a.color}">
      <div class="msg-head">
        <div class="msg-author">
          <div class="avatar-badge" style="background:${a.color}">${esc(a.avatar)}</div>
          <div>
            <strong>${esc(a.name)}</strong>
            <span class="msg-role"> • ${esc(a.role)}</span>
          </div>
        </div>
        <span class="pill-neutral">${esc(a.badge)}</span>
      </div>
      <div class="tool-trace"><strong>Tool Call:</strong> ${esc(entry.tool_call.name)} → ${esc(entry.tool_call.summary)}</div>
      <div class="msg-body"><p>${formatBold(entry.message)}</p></div>
    </div>
  `;
}

// =============================================================================
// TAB 2: ALL-POSITION INTERACTIVE 2-AXIS SCOUTING MATRIX & DOSSIERS
// =============================================================================
function bindMatrixEvents() {
  document.querySelectorAll("#matrixRoomPills .room-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.matrixRoom = btn.dataset.room;
      document.querySelectorAll("#matrixRoomPills .room-pill").forEach((b) => b.classList.toggle("active", b === btn));
      const roomDefaults = { TE: "Oronde Gadsden", WR: "Puka Nacua", DL_EDGE: "Will Anderson", OL: "Darnell Wright", DB: "Brian Branch" };
      const defId = findIdByName(roomDefaults[state.matrixRoom]);
      if (defId) state.selectedMatrixId = defId;
      renderMatrixKpis();
      renderMatrix();
      if (state.selectedMatrixId) loadDossier(state.selectedMatrixId);
    });
  });

  ["filterYear", "filterActiveOnly", "filterOptOutOnly"].forEach((id) => {
    document.getElementById(id).addEventListener("change", renderMatrix);
  });
}

function renderMatrixKpis() {
  const meta = state.rooms[state.matrixRoom];
  const rows = state.prospects.filter((p) => p.room === state.matrixRoom);
  const pbCount = rows.filter((p) => p.is_pro_bowl || p.is_all_pro).length;
  document.getElementById("matrixTitle").textContent = `${meta.label} — Two-Axis Scouting Matrix`;
  document.getElementById("matrixSubtitle").textContent = meta.headlineStat;

  document.getElementById("matrixKpiRow").innerHTML = `
    <div class="kpi-card">
      <div class="kpi-label">${esc(meta.short)} Prospects</div>
      <div class="kpi-val teal">${rows.length}</div>
      <div class="kpi-note">100% have 10 Hz skill tracking</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">3-Cone Opt-Out Rate</div>
      <div class="kpi-val coral">${meta.skip3ConePct}%</div>
      <div class="kpi-note">${meta.skipFortyPct}% also skipped 40-yard dash</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Pro Bowlers / All-Pros</div>
      <div class="kpi-val amber">${pbCount}</div>
      <div class="kpi-note">In 2023–2025 Combine cohort</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Key Verified Signal</div>
      <div class="kpi-val navy" style="font-size:15px; line-height:1.3; margin-top:4px">${esc(meta.secondaryStat.split("|")[0])}</div>
      <div class="kpi-note">Regular-Season NFL verified</div>
    </div>
  `;
}

function bubbleColor(p) {
  if (p.room === "TE" || p.room === "WR") {
    if (p.yprr == null) return "#94a3b8";
    if (p.yprr >= 1.6) return "#0d9488";
    if (p.yprr >= 1.25) return "#2563eb";
    if (p.yprr >= 0.9) return "#d97706";
    return "#dc2626";
  }
  if (p.room === "DL_EDGE") {
    const s = p.sacks || 0;
    if (s >= 10) return "#0d9488";
    if (s >= 4) return "#2563eb";
    if (s >= 1) return "#d97706";
    return "#94a3b8";
  }
  if (p.room === "OL") {
    if (p.pressure_allowed_rate == null) return "#94a3b8";
    if (p.pressure_allowed_rate <= 0.06) return "#0d9488";
    if (p.pressure_allowed_rate <= 0.085) return "#2563eb";
    if (p.pressure_allowed_rate <= 0.105) return "#d97706";
    return "#dc2626";
  }
  const sn = p.snaps_per_season || 0;
  if (sn >= 700) return "#0d9488";
  if (sn >= 400) return "#2563eb";
  if (sn >= 150) return "#d97706";
  return "#94a3b8";
}

function renderMatrix() {
  const svg = document.getElementById("matrixSvg");
  const meta = state.rooms[state.matrixRoom];
  if (!meta) return;
  const yr = document.getElementById("filterYear").value;
  const activeOnly = document.getElementById("filterActiveOnly").checked;
  const optOnly = document.getElementById("filterOptOutOnly").checked;

  const list = state.prospects.filter((p) => {
    if (p.room !== state.matrixRoom || p.physics_index == null || p.combine_weight == null) return false;
    if (yr !== "all" && String(p.draft_year) !== yr) return false;
    if (optOnly && !p.opted_out_forty) return false;
    if (activeOnly) {
      if (p.room === "TE" || p.room === "WR") return (p.reg_routes || 0) >= 50;
      if (p.room === "OL") return (p.pass_pro_snaps || 0) >= 80;
      return (p.snaps_per_season || 0) >= 150;
    }
    return true;
  });

  const W = 760, H = 460;
  const pad = { l: 58, r: 24, t: 30, b: 48 };
  const [xMin, xMax] = meta.weightRange;
  const yMin = 8, yMax = 98;
  const sx = (w) => pad.l + ((Math.max(xMin, Math.min(xMax, w)) - xMin) / (xMax - xMin)) * (W - pad.l - pad.r);
  const sy = (v) => H - pad.b - ((Math.max(yMin, Math.min(yMax, v)) - yMin) / (yMax - yMin)) * (H - pad.t - pad.b);

  const xSplit = sx(meta.weightSplit), ySplit = sy(52);
  let html = "";

  html += `<rect x="${xSplit}" y="${pad.t}" width="${W - pad.r - xSplit}" height="${ySplit - pad.t}" fill="#f0fdfa"/>`;
  html += `<rect x="${pad.l}" y="${pad.t}" width="${xSplit - pad.l}" height="${ySplit - pad.t}" fill="#fffbeb"/>`;
  html += `<rect x="${xSplit}" y="${ySplit}" width="${W - pad.r - xSplit}" height="${H - pad.b - ySplit}" fill="#eff6ff"/>`;
  html += `<rect x="${pad.l}" y="${ySplit}" width="${xSplit - pad.l}" height="${H - pad.b - ySplit}" fill="#fef2f2"/>`;

  const stepW = xMax - xMin > 80 ? 15 : 10;
  for (let w = Math.ceil(xMin / stepW) * stepW; w <= xMax; w += stepW) {
    const x = sx(w);
    html += `<line x1="${x}" y1="${pad.t}" x2="${x}" y2="${H - pad.b}" stroke="#e2e8f0" stroke-dasharray="3,3"/>`;
    html += `<text x="${x}" y="${H - pad.b + 18}" text-anchor="middle" font-size="11" fill="#475569">${w}</text>`;
  }
  for (let t = 20; t <= 90; t += 15) {
    const y = sy(t);
    html += `<line x1="${pad.l}" y1="${y}" x2="${W - pad.r}" y2="${y}" stroke="#e2e8f0" stroke-dasharray="3,3"/>`;
    html += `<text x="${pad.l - 10}" y="${y + 4}" text-anchor="end" font-size="11" fill="#475569">${t}</text>`;
  }

  html += `<line x1="${xSplit}" y1="${pad.t}" x2="${xSplit}" y2="${H - pad.b}" stroke="#475569" stroke-width="1.4" stroke-dasharray="5,4"/>`;
  html += `<line x1="${pad.l}" y1="${ySplit}" x2="${W - pad.r}" y2="${ySplit}" stroke="#475569" stroke-width="1.4" stroke-dasharray="5,4"/>`;

  html += `<text x="${W - pad.r - 8}" y="${pad.t + 17}" text-anchor="end" font-size="11" font-weight="800" fill="#115e59">${esc(meta.quadrants.topRight)}</text>`;
  html += `<text x="${pad.l + 8}" y="${pad.t + 17}" text-anchor="start" font-size="11" font-weight="800" fill="#92400e">${esc(meta.quadrants.topLeft)}</text>`;
  html += `<text x="${W - pad.r - 8}" y="${H - pad.b - 9}" text-anchor="end" font-size="11" font-weight="800" fill="#1e3a8a">${esc(meta.quadrants.botRight)}</text>`;
  html += `<text x="${pad.l + 8}" y="${H - pad.b - 9}" text-anchor="start" font-size="11" font-weight="800" fill="#991b1b">${esc(meta.quadrants.botLeft)}</text>`;

  html += `<text x="${(pad.l + W - pad.r) / 2}" y="${H - 8}" text-anchor="middle" font-size="12" font-weight="700" fill="#334155">Official Combine Weight (lbs)</text>`;
  html += `<text x="16" y="${(pad.t + H - pad.b) / 2}" text-anchor="middle" font-size="12" font-weight="700" fill="#334155" transform="rotate(-90 16 ${(pad.t + H - pad.b) / 2})">${esc(meta.scoreLabel)}</text>`;
  html += `<text x="${W - pad.r - 8}" y="17" text-anchor="end" font-size="10.5" fill="#475569">Color = ${esc(meta.outcomeLabel)} (Teal=Elite, Blue=Good, Amber=Mid, Red=Low) • Gold Ring = Pro Bowl/All-Pro</text>`;

  const spots = new Set(meta.spotlightNames || []);
  const placedLabels = [];
  for (const p of list) {
    const cx = sx(p.combine_weight);
    const cy = sy(p.physics_index);
    const r = 5.5 + Math.min(7.5, (p.snaps_per_season || 80) / 135);
    const col = bubbleColor(p);
    const isSel = p.nfl_id === state.selectedMatrixId;

    if (p.is_pro_bowl || p.is_all_pro) {
      html += `<circle cx="${cx}" cy="${cy}" r="${r + 3}" fill="none" stroke="#eab308" stroke-width="2.3"/>`;
    }
    if (isSel) {
      html += `<circle cx="${cx}" cy="${cy}" r="${r + 5}" fill="none" stroke="#0f172a" stroke-width="2.2"/>`;
    }
    html += `<circle class="pt-dot" data-id="${p.nfl_id}" cx="${cx}" cy="${cy}" r="${r}" fill="${col}" fill-opacity="0.88" stroke="#ffffff" stroke-width="1.3" style="cursor:pointer"/>`;

    if (spots.has(p.display_name) || isSel) {
      const rightSide = cx < W - 150;
      const anchor = rightSide ? "start" : "end";
      const lx = cx + (rightSide ? r + 6 : -(r + 6));
      let ly = cy + 3.5;
      // Multi-pass vertical collision repulsion among spotlight labels
      for (let pass = 0; pass < 6; pass++) {
        for (const prev of placedLabels) {
          if (Math.abs(lx - prev.lx) < 125 && Math.abs(ly - prev.ly) < 14.5) {
            ly = prev.ly + (ly >= prev.ly ? 14.5 : -14.5);
          }
        }
      }
      ly = Math.max(pad.t + 28, Math.min(H - pad.b - 18, ly));
      placedLabels.push({ lx, ly });
      html += `<text x="${lx}" y="${ly}" text-anchor="${anchor}" font-size="10.2" font-weight="700" fill="#0f172a" style="pointer-events:none">${esc(p.display_name)}</text>`;
    }
  }

  svg.innerHTML = html;

  const tooltip = document.getElementById("matrixTooltip");
  svg.querySelectorAll(".pt-dot").forEach((dot) => {
    dot.addEventListener("mouseenter", (e) => {
      const p = state.prospects.find((x) => x.nfl_id === Number(dot.dataset.id));
      if (!p) return;
      const statLine =
        p.room === "TE" || p.room === "WR"
          ? `NFL YPRR: <strong>${p.yprr ?? "N/A"}</strong> | Tgt%: ${p.target_rate != null ? Math.round(p.target_rate * 100) + "%" : "N/A"}`
          : p.room === "DL_EDGE"
          ? `Sacks: <strong>${p.sacks ?? 0}</strong> | Get-Off: <strong>${p.avg_get_off ?? "N/A"}s</strong>`
          : p.room === "OL"
          ? `Pressure Allowed: <strong>${p.pressure_allowed_rate != null ? (p.pressure_allowed_rate * 100).toFixed(1) + "%" : "N/A"}</strong> | Snaps/Yr: ${Math.round(p.snaps_per_season || 0)}`
          : `Snaps/Yr: <strong>${Math.round(p.snaps_per_season || 0)}</strong> | Tackles: ${p.tackles ?? 0}`;
      tooltip.innerHTML = `
        <strong>${esc(p.display_name)}</strong> (${p.nfl_position} • ${p.draft_year} ${p.draft_round ? "Rd " + p.draft_round : "UDFA"})<br/>
        Physics Index: <strong>${p.physics_index}</strong> | Weight: <strong>${p.combine_weight} lb</strong><br/>
        40-Yd: ${p.forty ? p.forty + "s" : "Skipped"} | NGS Ath: ${p.ngs_athleticism_score}<br/>
        ${statLine}
      `;
      tooltip.classList.remove("hidden");
      const rect = svg.getBoundingClientRect();
      tooltip.style.left = Math.min(rect.width - 255, Math.max(8, e.clientX - rect.left + 12)) + "px";
      tooltip.style.top = Math.max(8, e.clientY - rect.top - 12) + "px";
    });
    dot.addEventListener("mouseleave", () => tooltip.classList.add("hidden"));
    dot.addEventListener("click", () => {
      state.selectedMatrixId = Number(dot.dataset.id);
      renderMatrix();
      loadDossier(state.selectedMatrixId);
    });
  });
}

async function loadDossier(nflId) {
  const panel = document.getElementById("dossierPanel");
  const res = await fetch(`/api/prospects/${nflId}`);
  const d = await safeJson(res);
  const p = d.prospect;
  const pct = d.percentiles;

  const pillarColors = ["#0d9488", "#d97706", "#2563eb"];
  const pillarBar = (label, val, unit, pctVal, color) => `
    <div class="bar-row">
      <div class="bar-meta">
        <span>${esc(label)}</span>
        <strong>${val != null ? val + " " + unit : "N/A"} ${pctVal != null ? `(${ordinal(pctVal)} pct)` : ""}</strong>
      </div>
      <div class="bar-track"><div class="bar-fill" style="width:${pctVal ?? 0}%; background:${color}"></div></div>
    </div>
  `;

  const stat4 =
    p.room === "TE" || p.room === "WR"
      ? { l: "NFL YPRR", v: p.yprr ?? "N/A" }
      : p.room === "DL_EDGE"
      ? { l: "NFL Sacks", v: p.sacks ?? 0 }
      : p.room === "OL"
      ? { l: "Pressure %", v: p.pressure_allowed_rate != null ? (p.pressure_allowed_rate * 100).toFixed(1) + "%" : "N/A" }
      : { l: "Tackles", v: p.tackles ?? 0 };

  const stat5 =
    p.room === "TE" || p.room === "WR"
      ? { l: "Target %", v: p.target_rate != null ? Math.round(p.target_rate * 100) + "%" : "N/A" }
      : p.room === "DL_EDGE"
      ? { l: "Get-Off", v: p.avg_get_off != null ? p.avg_get_off + "s" : "N/A" }
      : { l: "Snaps / Yr", v: Math.round(p.snaps_per_season || 0) };

  panel.innerHTML = `
    <div class="dossier-head">
      <div>
        <h3>${esc(p.display_name)}</h3>
        <div class="muted small">${p.nfl_position} • ${esc(p.college_name || "")} • ${p.draft_year} ${p.draft_round ? `Rd ${p.draft_round} (#${p.draft_overall_pick})` : "UDFA"}</div>
      </div>
      <span class="${archetypePillClass(p.archetype)}">${esc(p.archetype)}</span>
    </div>

    ${p.is_all_pro || p.is_pro_bowl || p.opted_out_forty ? `
      <div class="badge-row">
        ${p.is_all_pro ? `<span class="pill-gold">★ AP All-Pro</span>` : ""}
        ${p.is_pro_bowl ? `<span class="pill-gold">★ Pro Bowl (${p.pro_bowl_original_ballot}x)</span>` : ""}
        ${p.opted_out_forty ? `<span class="pill-amber">Skipped 40-Yard Dash</span>` : ""}
      </div>` : ""}

    <div class="score-grid">
      <div class="score-box"><span>Physics Index</span><strong style="color:#0d9488">${p.physics_index ?? "N/A"}</strong></div>
      <div class="score-box"><span>Weight</span><strong>${p.combine_weight} lb</strong></div>
      <div class="score-box"><span>40-Yard</span><strong>${p.forty ? p.forty + "s" : "Opt-Out"}</strong></div>
      <div class="score-box"><span>${esc(stat4.l)}</span><strong>${esc(stat4.v)}</strong></div>
      <div class="score-box"><span>${esc(stat5.l)}</span><strong>${esc(stat5.v)}</strong></div>
      <div class="score-box"><span>NGS Ath</span><strong>${p.ngs_athleticism_score ?? "N/A"}</strong></div>
    </div>

    <h4 class="mini-head">10 Hz Combine Physics Breakdown (${esc(d.room_meta.short)} Room)</h4>
    ${pct.pillars.map((pl, idx) => pillarBar(pl.label, pl.value, pl.unit, pl.percentile, pillarColors[idx % 3])).join("")}
    ${pillarBar("Combine Weight Frame", p.combine_weight, "lbs", pct.weight_pct, "#1e3a8a")}

    <div class="divider"></div>
    <h4 class="mini-head">Nearest Verified NFL Movement Comps</h4>
    ${d.nearest_comps
      .map((c) => {
        const compMetric =
          p.room === "TE" || p.room === "WR" ? `${c.yprr ?? "-"} YPRR` :
          p.room === "DL_EDGE" ? `${c.sacks ?? 0} Sacks` :
          p.room === "OL" ? `${c.pressure_allowed_rate != null ? (c.pressure_allowed_rate * 100).toFixed(1) + "% Pres" : Math.round(c.snaps_per_season) + " sn/yr"}` :
          `${Math.round(c.snaps_per_season || 0)} sn/yr`;
        return `
        <div class="comp-row" data-comp="${c.nfl_id}">
          <div><strong>${c.is_all_pro || c.is_pro_bowl ? "★ " : ""}${esc(c.display_name)}</strong> <span class="muted">(${c.draft_year} • ${c.combine_weight} lb)</span></div>
          <div><span class="pill-teal">${c.similarity_pct}%</span> • <strong>${esc(compMetric)}</strong></div>
        </div>`;
      })
      .join("")}

    <button id="btnDossierToWarRoom" class="btn btn-primary btn-full mt-12">Send ${esc(p.display_name)} to AI War Room →</button>
  `;

  panel.querySelectorAll(".comp-row").forEach((row) => {
    row.addEventListener("click", () => {
      state.selectedMatrixId = Number(row.dataset.comp);
      renderMatrix();
      loadDossier(state.selectedMatrixId);
    });
  });

  document.getElementById("btnDossierToWarRoom").addEventListener("click", () => {
    document.getElementById("wrRoomFilter").value = p.room;
    document.getElementById("wrSearch").value = "";
    populateWarRoomDropdowns(p.nfl_id);
    switchTab("warroom");
    triggerWarRoomDebate({ prospectId: p.nfl_id });
  });
}

// =============================================================================
// TAB 3: CUSTOM 2027 ROOKIE LAB (DYNAMIC FOR ALL 5 POSITION ROOMS!)
// =============================================================================
function bindLabEvents() {
  document.getElementById("simRoom").addEventListener("change", (e) => {
    buildLabSlidersForRoom(e.target.value);
  });
  ["simName", "simWeight", "simForty", "simNgs", "simOptOut"].forEach((id) => {
    document.getElementById(id).addEventListener("input", runSimulationPreview);
    document.getElementById(id).addEventListener("change", runSimulationPreview);
  });
  document.getElementById("btnSimDebate").addEventListener("click", () => {
    if (!state.lastSimPayload) return;
    switchTab("warroom");
    triggerWarRoomDebate({
      customProspect: state.lastSimPayload,
      question: `Grade our simulated 2027 ${state.lastSimPayload.room} prospect ${state.lastSimPayload.display_name} and tell us what round to draft him.`,
    });
  });
}

function buildLabSlidersForRoom(roomId) {
  const meta = state.rooms[roomId];
  if (!meta) return;
  const wEl = document.getElementById("simWeight");
  wEl.min = meta.weightRange[0];
  wEl.max = meta.weightRange[1];
  wEl.value = meta.weightSplit + 2;

  const fortyDefaults = { TE: 4.74, WR: 4.52, DL_EDGE: 4.65, OL: 5.12, DB: 4.54 };
  document.getElementById("simForty").value = fortyDefaults[roomId] || 4.65;

  const wrap = document.getElementById("dynamicPillarSliders");
  wrap.innerHTML = meta.pillars
    .map(
      (pil, i) => `
      <div class="slider-group">
        <div class="slider-head">
          <label for="pil_${pil.key}">Pillar ${i + 1} — ${esc(pil.label)}</label>
          <strong id="val_${pil.key}">${pil.def} ${esc(pil.unit)}</strong>
        </div>
        <input id="pil_${pil.key}" data-key="${pil.key}" data-unit="${esc(pil.unit)}" type="range" min="${pil.min}" max="${pil.max}" step="${pil.step}" value="${pil.def}" />
      </div>`
    )
    .join("");

  wrap.querySelectorAll("input[type='range']").forEach((el) => {
    el.addEventListener("input", runSimulationPreview);
  });
  runSimulationPreview();
}

async function runSimulationPreview() {
  const room = document.getElementById("simRoom").value;
  const meta = state.rooms[room];
  if (!meta) return;
  const optOut = document.getElementById("simOptOut").checked;
  const fortyEl = document.getElementById("simForty");
  fortyEl.disabled = optOut;

  const payload = {
    room,
    display_name: document.getElementById("simName").value || `Custom 2027 ${meta.short}`,
    combine_weight: Number(document.getElementById("simWeight").value),
    forty: Number(fortyEl.value),
    opted_out_forty: optOut,
    ngs_athleticism_score: Number(document.getElementById("simNgs").value),
  };

  for (const pil of meta.pillars) {
    const el = document.getElementById(`pil_${pil.key}`);
    if (el) {
      payload[pil.key] = Number(el.value);
      document.getElementById(`val_${pil.key}`).textContent = `${Number(el.value).toFixed(pil.step < 1 ? 2 : 0)} ${pil.unit}`;
    }
  }
  state.lastSimPayload = payload;

  document.getElementById("valWeight").textContent = `${payload.combine_weight} lbs`;
  document.getElementById("valForty").textContent = optOut ? "Opt-Out" : `${payload.forty.toFixed(2)}s`;
  document.getElementById("valNgs").textContent = `${payload.ngs_athleticism_score} / 100`;

  const res = await fetch("/api/simulate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const d = await safeJson(res);
  const p = d.prospect;
  const sch = state.schemes.find((s) => s.id === state.selectedScheme) || state.schemes[0];
  const fitScore = Math.round(p.physics_index * sch.physicsWeight + p.blocking_grade * sch.frameWeight);

  document.getElementById("simResults").innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; flex-wrap:wrap; gap:8px;">
      <div>
        <strong style="font-size:18px">${esc(p.display_name)}</strong>
        <div class="muted small">${esc(meta.label)} • Benchmarked vs. 2025 Combine Tracking</div>
      </div>
      <span class="${archetypePillClass(p.archetype)}">${esc(p.archetype)}</span>
    </div>

    <div class="score-grid">
      <div class="score-box"><span>Live Physics</span><strong style="color:#0d9488">${p.physics_index}</strong></div>
      <div class="score-box"><span>${esc(p.projection_label)}</span><strong style="color:#1e3a8a; font-size:14.5px">${esc(p.projection_value)}</strong></div>
      <div class="score-box"><span>Scheme Fit</span><strong>${fitScore}/100</strong></div>
    </div>

    <h4 class="mini-head">Closest Verified NFL Comps (Out of ${state.prospects.length} Players)</h4>
    ${d.nearest_comps
      .map((c) => {
        const compMetric =
          room === "TE" || room === "WR" ? `${c.yprr ?? "-"} YPRR` :
          room === "DL_EDGE" ? `${c.sacks ?? 0} Sacks` :
          room === "OL" ? `${c.pressure_allowed_rate != null ? (c.pressure_allowed_rate * 100).toFixed(1) + "% Pres" : Math.round(c.snaps_per_season) + " sn/yr"}` :
          `${Math.round(c.snaps_per_season || 0)} sn/yr`;
        return `
        <div class="comp-row" style="cursor:default">
          <div><strong>${c.is_all_pro || c.is_pro_bowl ? "★ " : ""}${esc(c.display_name)}</strong> <span class="muted">(${c.draft_year} ${c.draft_round ? "Rd " + c.draft_round : "UDFA"} • ${c.combine_weight} lb)</span></div>
          <div><span class="pill-teal">${c.similarity_pct}% match</span> • <strong>${esc(compMetric)}</strong></div>
        </div>`;
      })
      .join("")}
  `;
}

// =============================================================================
// TAB 4: INSIDE THE 6 AI AGENTS
// =============================================================================
function renderBlueprintTab() {
  const wrap = document.getElementById("blueprintCards");
  wrap.innerHTML = state.agents
    .map(
      (a) => `
      <div class="card agent-card" style="border-top: 4px solid ${a.color}">
        <div class="agent-card-head">
          <div class="avatar-badge" style="background:${a.color}; width:36px; height:36px; font-size:12.5px">${esc(a.avatar)}</div>
          <div>
            <h3 style="margin:0; font-size:15.5px">${esc(a.name)}</h3>
            <div class="muted small">${esc(a.role)}</div>
          </div>
        </div>
        <h4 class="mini-head">Verified Big Data Bowl Playbook</h4>
        <ul>${a.expertise.map((e) => `<li>${esc(e)}</li>`).join("")}</ul>
        <h4 class="mini-head">Physics Tools</h4>
        <div class="tool-tags">${a.tools.map((t) => `<span class="tool-tag">${esc(t)}()</span>`).join("")}</div>
      </div>`
    )
    .join("");
}

init();
