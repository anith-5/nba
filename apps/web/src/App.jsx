import { Route, Routes } from "react-router-dom";
import Shell from "./components/Shell.jsx";
import SeoHead from "./components/SeoHead.jsx";
import Home from "./pages/Home.jsx";
import Games from "./pages/Games.jsx";
import Players from "./pages/Players.jsx";
import TradeMachine from "./pages/TradeMachine.jsx";
import PowerRankings from "./pages/PowerRankings.jsx";
import LeagueLeaders from "./pages/LeagueLeaders.jsx";
import BallKnowledge from "./pages/BallKnowledge.jsx";
import Predictions from "./pages/Predictions.jsx";
import Research from "./pages/Research.jsx";
import Simulator from "./pages/Simulator.jsx";
import ShotQuality from "./pages/ShotQuality.jsx";
import WinProbability from "./pages/WinProbability.jsx";
import LineupOptimizer from "./pages/LineupOptimizer.jsx";
import DefenseScanner from "./pages/DefenseScanner.jsx";
import PlayerTrajectory from "./pages/PlayerTrajectory.jsx";
import ClutchDNA from "./pages/ClutchDNA.jsx";
import ScoutingReport from "./pages/ScoutingReport.jsx";
import Prospects from "./pages/Prospects.jsx";
import RuleSimulator from "./pages/RuleSimulator.jsx";
import GMAssistant from "./pages/GMAssistant.jsx";
import ShotEvaluator from "./pages/ShotEvaluator.jsx";
import DraftSimulator from "./pages/DraftSimulator.jsx";
import DraftComps from "./pages/DraftComps.jsx";
import Privacy from "./pages/Privacy.jsx";
import Terms from "./pages/Terms.jsx";
import NotFound from "./pages/NotFound.jsx";
import HeadToHead from "./pages/HeadToHead.jsx";
import ArenaLayout from "./arena/ArenaLayout.jsx";
import ArenaHome from "./arena/pages/ArenaHome.jsx";
import JoinRoom from "./arena/pages/JoinRoom.jsx";
import CreateRoom from "./arena/pages/CreateRoom.jsx";
import WaitingRoom from "./arena/pages/WaitingRoom.jsx";
import OverUnder from "./arena/pages/games/OverUnder.jsx";
import ClosestTo from "./arena/pages/games/ClosestTo.jsx";
import Wordle from "./arena/pages/games/Wordle.jsx";
import FiveHints from "./arena/pages/games/FiveHints.jsx";
import HintAuction from "./arena/pages/games/HintAuction.jsx";
import ThemedDraft from "./arena/pages/games/ThemedDraft.jsx";
import BuildAPlayer from "./arena/pages/games/BuildAPlayer.jsx";
import EightyTwoOh from "./arena/pages/games/EightyTwoOh.jsx";
import ComingSoon from "./arena/pages/games/ComingSoon.jsx";

export default function App() {
  return (
    <div className="min-h-dvh bg-paper">
      <SeoHead />
      <Routes>
        <Route element={<Shell />}>
          <Route index element={<Home />} />
          <Route path="games" element={<Games />} />
          <Route path="players" element={<Players />} />
          <Route path="predictions" element={<Predictions />} />
          <Route path="trade" element={<TradeMachine />} />
          <Route path="research" element={<Research />} />
          <Route path="sim" element={<Simulator />} />
          <Route path="shot-quality" element={<ShotQuality />} />
          <Route path="win-prob" element={<WinProbability />} />
          <Route path="lineups" element={<LineupOptimizer />} />
          <Route path="defense" element={<DefenseScanner />} />
          <Route path="power-rankings" element={<PowerRankings />} />
          <Route path="leaders" element={<LeagueLeaders />} />
          <Route path="ball-knowledge" element={<BallKnowledge />} />
          <Route path="trajectory" element={<PlayerTrajectory />} />
          <Route path="clutch" element={<ClutchDNA />} />
          <Route path="scouting" element={<ScoutingReport />} />
          <Route path="prospects" element={<Prospects />} />
          <Route path="rules" element={<RuleSimulator />} />
          <Route path="gm" element={<GMAssistant />} />
          <Route path="shot-evaluator" element={<ShotEvaluator />} />
          <Route path="draft" element={<DraftSimulator />} />
          <Route path="draft-comps" element={<DraftComps />} />
          <Route path="head-to-head" element={<HeadToHead />} />
          <Route path="privacy" element={<Privacy />} />
          <Route path="terms" element={<Terms />} />
          {/* Arena hub, Wordle solo, and the not-yet-playable modes never need a
              realtime connection, so they stay outside ArenaLayout/SocketProvider
              — only lobby-based flows (join/create/room/over-under) connect the socket. */}
          <Route path="arena" element={<ArenaHome />} />
          <Route path="arena/games/wordle" element={<Wordle />} />
          <Route
            path="arena/games/trade-evaluator"
            element={<ComingSoon title="Trade Evaluator" description="Vote on who wins NBA trades then see the model's verdict." />}
          />
          <Route path="arena" element={<ArenaLayout />}>
            <Route path="join" element={<JoinRoom />} />
            <Route path="join/:code" element={<JoinRoom />} />
            <Route path="create/:mode" element={<CreateRoom />} />
            <Route path="room/:code" element={<WaitingRoom />} />
            <Route path="games/over-under/:code" element={<OverUnder />} />
            <Route path="games/closest-to/:code" element={<ClosestTo />} />
            <Route path="games/five-hints/:code" element={<FiveHints />} />
            <Route path="games/hint-auction/:code" element={<HintAuction />} />
            <Route path="games/draft/:code" element={<ThemedDraft />} />
            <Route path="games/build-a-player/:code" element={<BuildAPlayer />} />
            <Route path="games/82-0/:code" element={<EightyTwoOh />} />
          </Route>
          {/* Last route wins only if nothing above matched. */}
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </div>
  );
}
