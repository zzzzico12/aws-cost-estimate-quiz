import type { LeaderboardEntry } from "@quiz/shared";
import "./Leaderboard.css";

export function Leaderboard({ entries }: { entries: LeaderboardEntry[] }) {
  if (entries.length === 0) {
    return <p className="muted">まだ正解者がいません</p>;
  }

  return (
    <ol className="leaderboard">
      {entries.map((entry, index) => (
        <li className="leaderboard__row" key={`${entry.displayName}-${index}`}>
          <span className={`leaderboard__rank ${index === 0 ? "leaderboard__rank--top" : ""}`}>{index + 1}</span>
          <span className="leaderboard__name">{entry.displayName}</span>
          <span className="leaderboard__score">{entry.correctCount}問正解</span>
        </li>
      ))}
    </ol>
  );
}
