import "./VoteBarChart.css";

export interface VoteBarChartProps {
  choices: string[];
  tally: Record<string, number>;
  totalVotes: number;
  correctChoiceIndex: number;
}

const LETTERS = ["A", "B", "C", "D", "E", "F"];

export function VoteBarChart({ choices, tally, totalVotes, correctChoiceIndex }: VoteBarChartProps) {
  return (
    <div className="vote-chart">
      {choices.map((choice, index) => {
        const count = tally[String(index)] ?? 0;
        const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
        const isCorrect = index === correctChoiceIndex;
        return (
          <div className="vote-chart__row" key={index}>
            <div className="vote-chart__label">
              <span className="vote-chart__letter">{LETTERS[index] ?? index + 1}</span>
              <span className="vote-chart__choice-text">{choice}</span>
              {isCorrect && <span className="vote-chart__badge">正解</span>}
            </div>
            <div className="vote-chart__track">
              <div
                className={`vote-chart__bar ${isCorrect ? "vote-chart__bar--correct" : ""}`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="vote-chart__value">
              {pct}%<span className="vote-chart__count"> ({count}票)</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
