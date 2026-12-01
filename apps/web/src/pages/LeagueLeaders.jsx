import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";

const MODES = [
  { key: "per_game", label: "Per game" },
  { key: "totals", label: "Totals" },
];

function qualifierText(cat, mode, q) {
  if (!q) return "";
  if (cat.kind === "pct") {
    const noun = { fg_pct: "field goals", fg3_pct: "3-pointers", ft_pct: "free throws" }[cat.key];
    return `Minimum ${q[cat.key]} ${noun} made so far (${q.full_season[cat.key]} over a full season).`;
  }
  if (mode === "totals") return "No minimum for season totals.";
  return `Minimum ${q.games} games played so far — ${Math.round(q.games_share * 100)}% of team games (${q.full_season.games} over a full season).`;
}

function formatValue(cat, mode, value) {
  if (cat.kind === "pct") return `${value.toFixed(1)}%`;
  return mode === "per_game" ? value.toFixed(1) : value.toLocaleString();
}

function formatUpdated(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export default function LeagueLeaders() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [catKey, setCatKey] = useState("pts");
  const [mode, setMode] = useState("per_game");

  useEffect(() => {
    api
      .leaders()
      .then(setData)
      .catch((e) => setError(e.message || "Could not load league leaders."));
  }, []);

  const cat = useMemo(
    () => (data?.categories || []).find((c) => c.key === catKey) || data?.categories?.[0],
    [data, catKey],
  );

  if (error || !data) {
    return (
      <div className="animate-fade-in max-w-2xl">
        <h1 className="text-3xl font-bold text-ink">League Leaders</h1>
        <p className="mt-3 text-ink/70">{error || "Loading league leaders…"}</p>
      </div>
    );
  }

  const rows = cat ? (cat.kind === "pct" ? cat.leaders : cat[mode]) : [];
  const isPct = cat?.kind === "pct";
  const final = data.is_prior_season || data.complete;

  return (
    <div className="animate-fade-in space-y-6">
      <header className="max-w-3xl">
        <p className="hoop-stat-label">
          {data.season} {final ? "final" : `· through ${data.team_games} games`}
        </p>
        <h1 className="mt-1 text-3xl font-bold text-ink">League Leaders</h1>
        <p className="mt-2 text-ink/70">
          The top 10 in each category. Per-game and percentage leaders have to meet the
          NBA&apos;s qualifying minimums, so a hot start over a handful of games doesn&apos;t
          count.
        </p>
      </header>

      {/* One tab per category. Scrolls sideways on a phone instead of wrapping
          into a wall of buttons. */}
      <div role="tablist" aria-label="Stat category" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {data.categories.map((c) => (
          <button
            key={c.key}
            role="tab"
            type="button"
            aria-selected={c.key === cat?.key}
            title={c.label}
            onClick={() => setCatKey(c.key)}
            className={`shrink-0 rounded-xl border-2 border-ink px-3 py-1.5 font-hoop text-sm font-semibold transition ${
              c.key === cat?.key ? "bg-ink text-paper" : "bg-paper text-ink/70 hover:bg-ink/5 hover:text-ink"
            }`}
          >
            {c.short}
          </button>
        ))}
      </div>

      {cat && (
        <div className="hoop-card-outline max-w-3xl overflow-hidden p-0">
          <div className="hoop-panel-head flex-wrap">
            <div>
              <h2 className="text-lg font-bold text-ink">{cat.label}</h2>
              <p className="text-xs text-ink/60">{qualifierText(cat, mode, data.qualifiers)}</p>
            </div>
            <div
              className={`flex items-center gap-1 rounded-xl border-2 border-ink p-1 ${isPct ? "opacity-40" : ""}`}
              title={isPct ? "A percentage is the same per game and in total" : undefined}
            >
              {MODES.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  disabled={isPct}
                  aria-pressed={mode === m.key}
                  onClick={() => setMode(m.key)}
                  className={`rounded-lg px-3 py-1 text-sm font-semibold transition disabled:cursor-not-allowed ${
                    mode === m.key ? "bg-ink text-paper" : "text-ink/60 hover:text-ink"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {rows.length === 0 ? (
            <p className="px-4 py-6 text-sm text-ink/60">
              Nobody has met the qualifying minimum yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="hoop-table">
                <thead>
                  <tr>
                    <th className="w-10">#</th>
                    <th>Player</th>
                    <th>Team</th>
                    <th className="!text-right">GP</th>
                    {isPct && <th className="!text-right">Made-Att</th>}
                    <th className="!text-right">
                      {cat.short}
                      {!isPct && mode === "per_game" ? "/G" : ""}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.player_id}>
                      <td className="tabular-nums text-ink/60">{r.rank}</td>
                      <td>
                        <Link
                          to={`/players?q=${encodeURIComponent(r.name)}`}
                          className="font-semibold text-ink hover:text-terracotta"
                        >
                          {r.name}
                        </Link>
                      </td>
                      <td className="text-ink/60">{r.team}</td>
                      <td className="text-right tabular-nums text-ink/60">{r.gp}</td>
                      {isPct && (
                        <td className="text-right tabular-nums text-ink/60">
                          {r.made}-{r.att}
                        </td>
                      )}
                      <td className="text-right font-bold tabular-nums text-ink">
                        {formatValue(cat, mode, r.value)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <div className="max-w-3xl space-y-1.5 text-xs text-ink/60">
        <p>
          Qualifying minimums follow the NBA&apos;s rules: 70% of team games for per-game
          stats, and 300 field goals, 82 threes or 125 free throws made for the percentages,
          scaled to how many games have been played so far. Each player is measured against
          his own team&apos;s games.
        </p>
        <p>
          Source: NBA.com stats, refreshed once a day
          {formatUpdated(data.updated_at) ? ` · last updated ${formatUpdated(data.updated_at)}` : ""}.
        </p>
      </div>
    </div>
  );
}
