import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { NicknamePrompt } from "../components/NicknamePrompt.js";
import { CountdownTimer } from "../components/CountdownTimer.js";
import { ViewerVoteButtons } from "../components/ViewerVoteButtons.js";
import { VoteBarChart } from "../components/VoteBarChart.js";
import { Leaderboard } from "../components/Leaderboard.js";
import { useWebSocket } from "../lib/useWebSocket.js";
import { useQuiz } from "../lib/useQuiz.js";
import { getParticipantForSession, saveParticipant, type Participant } from "../lib/participant.js";
import { IconCheck, IconClose, IconLogo, IconTrophy } from "../components/icons.js";
import "./ViewerPage.css";

const PHASE_LABEL: Record<string, string> = {
  IDLE: "開始をお待ちください",
  VOTING_OPEN: "投票受付中",
  VOTING_CLOSED: "投票締切",
  RESULTS_SHOWN: "投票結果発表中",
  ANSWER_REVEALED: "正解発表",
};

export function ViewerPage() {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get("s");
  const [participant, setParticipant] = useState<Participant | null>(() =>
    sessionId ? getParticipantForSession(sessionId) : null
  );
  const [myChoices, setMyChoices] = useState<Record<number, number>>({});
  const { quiz } = useQuiz();

  const wsParams = participant && sessionId
    ? {
        sessionId,
        role: "viewer" as const,
        participantId: participant.participantId,
        displayName: participant.displayName,
      }
    : null;
  const { lastState, status, send } = useWebSocket(wsParams);

  if (!sessionId) {
    return (
      <div className="viewer-page viewer-page--centered">
        <div className="card text-center" style={{ maxWidth: 360 }}>
          <p>セッションIDが見つかりません。ホストが表示するQRコードからアクセスしてください。</p>
        </div>
      </div>
    );
  }

  if (!participant) {
    return (
      <div className="viewer-page viewer-page--centered">
        <NicknamePrompt onSubmit={(name) => setParticipant(saveParticipant(name, sessionId))} />
      </div>
    );
  }

  if (status !== "open" || !lastState) {
    return (
      <div className="viewer-page viewer-page--centered">
        <div className="stack gap-2 text-center" style={{ alignItems: "center" }}>
          <span className="spinner spinner--lg" />
          <p>接続中…</p>
        </div>
      </div>
    );
  }

  const state = lastState;
  const question = quiz?.questions[state.questionIndex];
  const myChoice = myChoices[state.questionIndex] ?? null;
  const isCorrect = myChoice !== null && myChoice === state.correctChoiceIndex;

  function vote(choiceIndex: number) {
    if (!question) return;
    setMyChoices((prev) => ({ ...prev, [state.questionIndex]: choiceIndex }));
    send({
      action: "viewer:vote",
      sessionId: sessionId!,
      questionIndex: state.questionIndex,
      choiceIndex,
    });
  }

  return (
    <div className="viewer-page">
      <header className="app-header">
        <span className="app-header__logo">
          <IconLogo size={22} />
        </span>
        <span className="app-header__title">AWSコスト予想クイズ</span>
        <span className="app-header__spacer" />
        <span className="badge badge--muted">{participant.displayName} さん</span>
      </header>

      <main className="viewer-main">
        {PHASE_LABEL[state.phase] && (
          <div className="badge badge--accent viewer-phase-badge">{PHASE_LABEL[state.phase]}</div>
        )}

        {state.phase === "IDLE" && (
          <div className="card text-center fade-in">
            <p>司会者がクイズを開始するまでお待ちください…</p>
          </div>
        )}

        {question && state.phase !== "IDLE" && (
          <div className="card fade-in stack gap-2">
            <h2>{question.title}</h2>
            {question.description && <p className="muted">{question.description}</p>}
            <img className="viewer-diagram" src={question.diagramImage} alt={question.title} />

            {(state.phase === "DIAGRAM_SHOWN" ||
              state.phase === "VOTING_OPEN" ||
              state.phase === "VOTING_CLOSED") && (
              <div className="stack gap-2">
                {state.phase === "DIAGRAM_SHOWN" && <p className="muted">まもなく投票が始まります…</p>}
                {state.phase === "VOTING_OPEN" && <CountdownTimer votingEndsAt={state.votingEndsAt} />}
                {state.phase === "VOTING_CLOSED" && (
                  <p className="muted">投票を締め切りました。結果発表をお待ちください…</p>
                )}
                <ViewerVoteButtons
                  choices={question.choices}
                  myChoice={myChoice}
                  disabled={state.phase !== "VOTING_OPEN"}
                  onVote={vote}
                />
              </div>
            )}

            {state.phase === "RESULTS_SHOWN" && state.tally && (
              <div className="stack gap-2">
                <p className="muted">みんなの投票結果はこちら。正解発表をお待ちください…</p>
                <VoteBarChart
                  choices={question.choices}
                  tally={state.tally}
                  totalVotes={state.totalVotes ?? 0}
                  correctChoiceIndex={-1}
                />
              </div>
            )}

            {state.phase === "ANSWER_REVEALED" && state.tally && state.correctChoiceIndex !== null && (
              <div className="stack gap-2">
                {myChoice !== null && (
                  <div className={`result-banner ${isCorrect ? "result-banner--correct" : "result-banner--wrong"}`}>
                    {isCorrect ? <IconCheck size={20} /> : <IconClose size={20} />}
                    {isCorrect ? "正解！" : "不正解"}
                  </div>
                )}
                <VoteBarChart
                  choices={question.choices}
                  tally={state.tally}
                  totalVotes={state.totalVotes ?? 0}
                  correctChoiceIndex={state.correctChoiceIndex}
                />
              </div>
            )}
          </div>
        )}

        {state.phase === "ANSWER_REVEALED" && (
          <div className="card fade-in">
            <h3 className="section-title">
              <IconTrophy size={18} />
              ランキング
            </h3>
            <Leaderboard entries={state.leaderboard} />
          </div>
        )}
      </main>
    </div>
  );
}
