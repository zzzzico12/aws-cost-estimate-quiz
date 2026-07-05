import { IconCheck } from "./icons.js";
import "./ViewerVoteButtons.css";

export interface ViewerVoteButtonsProps {
  choices: string[];
  myChoice: number | null;
  disabled: boolean;
  onVote: (choiceIndex: number) => void;
}

const LETTERS = ["A", "B", "C", "D", "E", "F"];

export function ViewerVoteButtons({ choices, myChoice, disabled, onVote }: ViewerVoteButtonsProps) {
  return (
    <div className="vote-choices">
      {choices.map((choice, index) => {
        const selected = myChoice === index;
        return (
          <button
            key={index}
            disabled={disabled}
            onClick={() => onVote(index)}
            className={`vote-choice ${selected ? "vote-choice--selected" : ""}`}
          >
            <span className="vote-choice__letter">{LETTERS[index] ?? index + 1}</span>
            <span className="vote-choice__text">{choice}</span>
            {selected && (
              <span className="vote-choice__check">
                <IconCheck size={16} />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
