# Gridiron AI War Room — Multi-Agent NFL Scouting Prototype

An interactive **Multi-Agent NFL Scouting War Room** built on **510 real NFL Scouting Combine prospects (2023–2025 draft classes)** and **10 Hz Combine & Regular-Season NFL movement tracking** from the 2027 NFL Big Data Bowl.

Instead of asking an LLM to guess statistics from raw CSVs, this prototype pairs a **deterministic 10 Hz physics & analytics engine** with **6 specialized Position Scout AI Agents** who run real data tools, debate opposing matchup perspectives, and synthesize draft-day decisions under your chosen Team Scheme.

---

## Verified 10 Hz Combine Discoveries Across All 510 Prospects

Across all 510 prospects, **64% skipped the 3-Cone** (including **80% of DBs** and **70% of WRs**), yet **100% completed tracked position skill drills**:

| Position Room | Prospects | 3-Cone Opt-Out | Verified 10 Hz Combine Signal | Real NFL Proof in Cohort |
| :--- | :---: | :---: | :--- | :--- |
| **Tight Ends (`TE`)** | 43 | 56% | 3-Pillar `TETI` → NFL YPRR **`r = +0.73*`** (vs `-0.04` for 40-yd); Shorts → Pads Braking **`r = +0.68*`**; Weight → Pass Pro **`r = -0.52*`** | **Oronde Gadsden** (Rd 5 opt-out, #1 TETI `74.0`, `1.72` YPRR), **Tucker Kraft** (`1.82` YPRR), **Gunnar Helm** (`4.84` forty sleeper) |
| **Wide Receivers (`WR`)** | 106 | 70% | Gauntlet Turn-Upfield Bend → NFL YPRR **`r = +0.31*`** (`p = 0.013`, matching NGS Final Score; 40-yd is `-0.13`) | **Puka Nacua** (Rd 5, skipped 40, `56` NGS → `8.75 yd/s²` Gauntlet bend → `3.26` YPRR All-Pro!) |
| **Pass Rush / D-Line (`DL_EDGE`)** | 118 | 64% | Interior DL `RUN_THE_HOOP` speed → **Sacks `r = +0.58*`**, 1s Burst → **Sacks `r = +0.51*`**; Physics Index → **Get-Off `r = -0.44*`** & **In-Game Accel `r = +0.47*`** | **Will Anderson** (All-Pro), **Byron Young** (`27.5` sacks), **Tuli Tuipulotu** (skipped 40, Pro Bowl) |
| **Offensive Line (`OL`)** | 121 | 50% | Combine Braking Decel → lower peak pressure probability allowed (`r = -0.23`) | **Darnell Wright** (All-Pro), **Tate Ratledge** (`4.9%` pressure), **T.J. Bass** (UDFA, `5.0%` pressure) |
| **Defensive Backs (`DB`)** | 122 | 80% | 100% Backpedal & 45° Transition tracking solves the Combine's biggest agility blind spot | **Brian Branch** (`4.58` forty, `60` NGS → `70.3` Physics → Pro Bowl), **Mike Sainristil** (`94.3` Physics) |

---

## The 6 Specialized AI Scout Agents

1. **Coach Vance (`TE`)** — Tight End Route & Transition Scout (`TETI`, cut-exit burst, opt-out sleepers)
2. **Coach Sterling (`WR`)** — Wide Receiver & Space-Game Scout (Gauntlet cornering, YAC & slot translation)
3. **Coach Striker (`DL_EDGE`)** — Pass-Rush & Defensive Line Scout (`RUN_THE_HOOP` bend, 0–1s burst, get-off)
4. **Coach Kowalski (`OL`)** — Offensive Line & Pass-Protection Scout (mirror decel, blocking mass anchor)
5. **Coach Lockdown (`DB`)** — Defensive Back & Coverage Scout (backpedal plant, 45° break, opposing WR/TE matchup check)
6. **Director Hayes (`GM`)** — Head GM & War-Room Coordinator (synthesizes specialist reports under your active Team Scheme)

---

## Features

* **1. AI War Room Debate & Chat:** Pick any of the **510 prospects**, compare two players head-to-head, or ask freeform scouting questions. The War Room automatically matches the primary position scout + opposing matchup scout + Head GM, showing every deterministic tool call transparently.
* **2. All-Position 2-Axis Scouting Matrix & Dossiers:** Interactive SVG quadrant board for all 5 position rooms (`Weight` vs. `Physics Index`), Pro Bowl/All-Pro gold rings, 40-opt-out filters, and click-to-inspect dossiers with nearest verified NFL movement comps.
* **3. Custom 2027 Rookie Simulator Lab:** Simulate any hypothetical 2027 Combine prospect across all 5 positions with dynamic drill sliders, live NFL comp matching, and on-demand AI Scout grading.
* **4. Kaggle Research Notebook Included:** Full publication-ready Tight End Transition Index analysis in [`notebooks/big_data_bowl_2027_tight_end_transition_index.ipynb`](notebooks/big_data_bowl_2027_tight_end_transition_index.ipynb).

---

## Quick Start (Run Locally for Free)

### 1. Install & Run (Works Immediately — Zero API Key Required!)
```bash
npm install
npm start
```
Open `http://localhost:8080`. Without an API key, the app runs seamlessly using the built-in **Deterministic Physics Scout Engine**.

### 2. Optional: Enable Live AI Scout Synthesis (Free Tier)
Copy `.env.example` to `.env` (or export in your shell) with a free Google AI Studio API key:
```bash
export GEMINI_API_KEY="your-api-key-here"
npm start
```
*(Never commit `.env` or real API keys to GitHub.)*

### 3. Deploy Free Online
Because this app runs a lightweight Node.js Express backend (`server.js`) that keeps `GEMINI_API_KEY` safely on the server, deploy it to any free Node.js cloud host (such as **Google Cloud Run** or **Render**) and set `GEMINI_API_KEY` in the host's environment variables.

---

## Data Attribution & Non-Commercial Notice
Derived feature summaries are based on the **2027 NFL Big Data Bowl** Kaggle competition dataset strictly for **educational, personal learning, and non-commercial portfolio use**. No raw NFL Next Gen Stats tracking frames are redistributed or commercialized.
