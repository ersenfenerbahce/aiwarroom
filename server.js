const express = require("express");
const path = require("path");
const { PROSPECTS, POSITION_ROOMS, RESEARCH_BENCHMARKS } = require("./data/prospects");
const {
  SCHEMES,
  AGENT_PROFILES,
  findProspect,
  getProspectDossier,
  simulateCustomProspect,
  runWarRoomDebate,
  runSingleAgentChat,
} = require("./agents/scoutingEngine");

const app = express();
app.use(express.json({ limit: "1mb" }));
app.use((req, _res, next) => {
  if (req.path.startsWith("/api/")) console.log(`[API] ${req.method} ${req.path}`);
  next();
});
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    prospects_loaded: PROSPECTS.length,
    rooms: Object.keys(POSITION_ROOMS),
    agents_count: Object.keys(AGENT_PROFILES).length,
    live_ai_available: Boolean(process.env.GEMINI_API_KEY),
  });
});

app.get("/api/prospects", (_req, res) => {
  res.json({
    prospects: PROSPECTS,
    rooms: POSITION_ROOMS,
    benchmarks: RESEARCH_BENCHMARKS,
    schemes: Object.values(SCHEMES),
    agents: Object.values(AGENT_PROFILES).map(({ systemPrompt, ...pub }) => pub),
    live_ai_available: Boolean(process.env.GEMINI_API_KEY),
  });
});

app.get("/api/prospects/:id", (req, res) => {
  const p = findProspect(req.params.id);
  if (!p) return res.status(404).json({ error: "Prospect not found" });
  return res.json(getProspectDossier(p));
});

app.post("/api/simulate", (req, res) => {
  try {
    res.json(simulateCustomProspect(req.body || {}));
  } catch (err) {
    res.status(400).json({ error: err.message || "Invalid simulation parameters" });
  }
});

app.post("/api/warroom/debate", async (req, res) => {
  try {
    res.json(await runWarRoomDebate(req.body || {}));
  } catch (err) {
    res.status(500).json({ error: err.message || "War room evaluation failed" });
  }
});

app.post("/api/warroom/chat", async (req, res) => {
  try {
    const { agentId, message, prospectId, schemeId } = req.body || {};
    if (!message || !String(message).trim()) {
      return res.status(400).json({ error: "Please enter a scouting question." });
    }
    return res.json(await runSingleAgentChat({ agentId, message: String(message).trim(), prospectId, schemeId }));
  } catch (err) {
    return res.status(500).json({ error: err.message || "Scout chat failed" });
  }
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

const PORT = Number(process.env.PORT) || 8080;
const host =
  process.env.K_SERVICE || process.env.RENDER || process.env.RAILWAY_ENVIRONMENT
    ? "0.0.0.0"
    : "127.0.0.1";

app.listen(PORT, host, () => {
  console.log(`Gridiron AI War Room (510 Prospects) running at http://localhost:${PORT}`);
});
