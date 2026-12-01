const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8001";

async function request(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { "Content-Type": "application/json", ...options.headers },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || err.message || "Request failed");
  }
  return res.json();
}

export const api = {
  // Core
  health: () => request("/health"),
  scoreboard: () => request("/live/scoreboard"),
  teams: () => request("/teams"),
  standings: () => request("/standings"),
  powerRankings: () => request("/power-rankings"),
  leaders: () => request("/leaders"),
  searchPlayers: (q) => request(`/players/search?q=${encodeURIComponent(q)}`),
  playerProfile: (id) => request(`/players/${id}/profile`),
  validateTrade: (body) =>
    request("/trades/validate", { method: "POST", body: JSON.stringify(body) }),

  // Game Predictor
  predictionStatus: () => request("/predictions/status"),
  setupPrediction: () => request("/predictions/setup", { method: "POST" }),
  predictGame: (body) =>
    request("/predictions/game", { method: "POST", body: JSON.stringify(body) }),

  // Shot Quality xFG%
  shotQuality: (playerId) => request(`/shot-quality/player/${playerId}`),
  evaluateShot: (body) =>
    request("/shot-quality/evaluate-shot", { method: "POST", body: JSON.stringify(body) }),

  // Win Probability
  winProbLive: () => request("/win-probability/live"),
  winProbCalc: (body) =>
    request("/win-probability/calculate", { method: "POST", body: JSON.stringify(body) }),

  // Lineup Optimizer
  lineupsByTeam: (teamId) => request(`/lineups/team/${teamId}`),
  lineupTeams: () => request("/lineups/teams"),
  lineupRoster: (teamId) => request(`/lineups/roster/${teamId}`),
  lineupModelStatus: () => request("/lineups/model/status"),
  lineupModelTrain: () => request("/lineups/model/train", { method: "POST" }),
  lineupPredict: (playerIds) => request("/lineups/predict", { method: "POST", body: JSON.stringify({ player_ids: playerIds }) }),
  lineupPlayerSearch: (q) => request(`/lineups/players/search?q=${encodeURIComponent(q)}`),

  // Defense Scanner
  defenseVulnerabilities: (teamId) => request(`/defense/team/${teamId}/vulnerabilities`),
  defenseTeams: () => request("/defense/teams"),
  defenseLeague: () => request("/defense/league"),

  // Player Development Trajectory
  playerTrajectory: (playerId) => request(`/trajectory/player/${playerId}`),

  // Clutch DNA
  clutchLeaderboard: (limit = 25) => request(`/clutch/leaderboard?limit=${limit}`),
  clutchPlayer: (playerId) => request(`/clutch/player/${playerId}`),

  // AI Scouting Report
  scoutingReport: (playerId, teamContext = "") =>
    request(`/scouting/player/${playerId}?team_context=${encodeURIComponent(teamContext)}`, {
      method: "POST",
    }),

  // International Prospects
  prospects: () => request("/prospects/"),
  prospect: (slug) => request(`/prospects/${slug}`),
  searchProspects: (body) =>
    request("/prospects/search", { method: "POST", body: JSON.stringify(body) }),

  // Rule Simulator
  simulateRule: (body) =>
    request("/rules/simulate", { method: "POST", body: JSON.stringify(body) }),
  ruleScenarios: () => request("/rules/scenarios"),

  // GM Assistant
  gmChat: (body) =>
    request("/gm-assistant/chat", { method: "POST", body: JSON.stringify(body) }),

  // Trade Machine
  tradeTeams: () => request("/trades/teams"),
  tradePlayerSearch: (q) => request(`/trades/players/search?q=${encodeURIComponent(q)}`),
  tradeRoster: (abbr) => request(`/trades/roster/${encodeURIComponent(abbr)}`),
  analyzeTrade: (body) =>
    request("/trades/analyze", { method: "POST", body: JSON.stringify(body) }),

  // Draft Simulator
  draftStatus: () => request("/draft/status"),
  draftSetup: (body) =>
    request("/draft/setup", { method: "POST", body: JSON.stringify(body) }),
  draftRedraft: (body) =>
    request("/draft/redraft", { method: "POST", body: JSON.stringify(body) }),
  draftPick: (body) =>
    request("/draft/pick", { method: "POST", body: JSON.stringify(body) }),
  draftSimulate: (body) =>
    request("/draft/simulate", { method: "POST", body: JSON.stringify(body) }),

  // Draft Prospect Comparison
  draftCompList: () => request("/draft-comp/list"),
  draftComp: (slug) => request(`/draft-comp/${slug}`),

  // Head-to-Head player-season comparison
  h2hSearch: (q) => request(`/head-to-head/search?q=${encodeURIComponent(q)}`),
  h2hSeasons: (playerId) => request(`/head-to-head/player/${playerId}/seasons`),
  h2hCompare: (aId, aSeason, bId, bSeason) =>
    request(
      `/head-to-head/compare?a_id=${aId}&a_season=${encodeURIComponent(aSeason)}` +
      `&b_id=${bId}&b_season=${encodeURIComponent(bSeason)}`,
    ),
};
