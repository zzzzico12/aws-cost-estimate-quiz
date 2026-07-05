import { useEffect, useRef, useState } from "react";
import { QrCode } from "../components/QrCode.js";
import { Leaderboard } from "../components/Leaderboard.js";
import { VoteBarChart } from "../components/VoteBarChart.js";
import { useWebSocket } from "../lib/useWebSocket.js";
import { useQuiz } from "../lib/useQuiz.js";
import { createNewHostCredentials, getOrCreateHostCredentials } from "../lib/sessionId.js";
import { IconChart, IconLogo, IconPlay, IconStar, IconStop, IconTrophy } from "../components/icons.js";
import "./HostPage.css";

const DEFAULT_DURATION_SEC = 15;

const PHASE_LABEL: Record<string, string> = {
  IDLE: "待機中",
  VOTING_OPEN: "投票受付中",
  VOTING_CLOSED: "投票締切",
  RESULTS_SHOWN: "投票結果発表中",
  ANSWER_REVEALED: "正解発表済み",
};

export function HostPage() {
  const [{ sessionId, hostToken }] = useState(() => getOrCreateHostCredentials());
  const { quiz } = useQuiz();
  const { lastState, status, lastQrCode, send } = useWebSocket({ sessionId, role: "host", hostToken });
  const [durationSec, setDurationSec] = useState(DEFAULT_DURATION_SEC);
  const [shownQuestions, setShownQuestions] = useState<Set<number>>(new Set());
  const autoCloseHandled = useRef<number | null>(null);
  const qrRequested = useRef(false);

  useEffect(() => {
    if (lastState && lastState.questionIndex >= 0) {
      setShownQuestions((prev) => new Set(prev).add(lastState.questionIndex));
    }
  }, [lastState?.questionIndex]);

  useEffect(() => {
    if (status !== "open" || qrRequested.current) return;
    qrRequested.current = true;
    send({ action: "host:getQrCode", sessionId, url: `${window.location.origin}/view?s=${sessionId}` });
  }, [status, sessionId, send]);

  useEffect(() => {
    if (!lastState || lastState.phase !== "VOTING_OPEN" || !lastState.votingEndsAt) return;
    if (autoCloseHandled.current === lastState.votingEndsAt) return;
    autoCloseHandled.current = lastState.votingEndsAt;
    const delay = Math.max(0, lastState.votingEndsAt - Date.now());
    const timer = setTimeout(() => {
      send({ action: "host:closeVoting", sessionId });
    }, delay);
    return () => clearTimeout(timer);
  }, [lastState?.phase, lastState?.votingEndsAt, sessionId, send]);

  if (status !== "open" || !lastState) {
    return (
      <div className="host-loading">
        <span className="spinner spinner--lg" />
        <p>接続中…</p>
      </div>
    );
  }

  const viewerUrl = `${window.location.origin}/view?s=${sessionId}`;
  const question = quiz?.questions[lastState.questionIndex];

  return (
    <div className="host-page">
      <header className="app-header">
        <span className="app-header__logo">
          <IconLogo size={22} />
        </span>
        <span className="app-header__title">AWSコスト予想クイズ — ホスト</span>
        <span className="app-header__spacer" />
        {PHASE_LABEL[lastState.phase] && (
          <span className="badge badge--accent">{PHASE_LABEL[lastState.phase]}</span>
        )}
      </header>

      <div className="host-layout">
        <aside className="host-sidebar">
          <div className="card stack gap-2 text-center">
            {lastQrCode ? (
              <div className="qr-card">
                <div className="qr-card__frame">
                  <img src={`data:image/png;base64,${lastQrCode.qrBase64}`} alt="QRコード" width={188} height={188} />
                </div>
                <div className="qr-card__hint">スマホでスキャンして参加</div>
              </div>
            ) : (
              <QrCode value={viewerUrl} />
            )}
            <div className="host-url">{lastQrCode?.shortUrl ?? viewerUrl}</div>
            <div className="badge badge--muted" style={{ alignSelf: "center" }}>
              参加者 {lastState.viewerCount ?? 0} 人
            </div>
          </div>

          <div className="card stack gap-2">
            <button
              className="btn btn--danger btn--block"
              onClick={() => {
                if (confirm("投票データをリセットします。よろしいですか？")) {
                  send({ action: "host:resetSession", sessionId });
                }
              }}
            >
              セッションをリセット
            </button>
            <button
              className="btn btn--ghost btn--block"
              onClick={() => {
                if (confirm("新しいセッションを開始します（QRコードが変わります）。よろしいですか？")) {
                  createNewHostCredentials();
                  window.location.reload();
                }
              }}
            >
              新しいセッションを開始
            </button>
          </div>
        </aside>

        <main className="host-main">
          <section className="card">
            <h2 className="host-section-title">問題バンク</h2>
            <div className="question-bank">
              {quiz?.questions.map((q, index) => {
                const active = lastState.questionIndex === index;
                return (
                  <button
                    key={q.id}
                    onClick={() => send({ action: "host:setQuestion", sessionId, questionIndex: index })}
                    className={`question-chip ${active ? "question-chip--active" : ""}`}
                  >
                    <span className="question-chip__num">Q{index + 1}</span>
                    <span className="question-chip__title">{q.title}</span>
                    {shownQuestions.has(index) && (
                      <span className="badge badge--muted question-chip__badge">出題済み</span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {question && (
            <section className="card fade-in stack gap-3">
              <div className="stack gap-2">
                <h2>
                  Q{lastState.questionIndex + 1}. {question.title}
                </h2>
                {question.description && <p className="muted">{question.description}</p>}
                <img className="host-diagram" src={question.diagramImage} alt={question.title} />
                {(lastState.phase === "DIAGRAM_SHOWN" ||
                  lastState.phase === "VOTING_OPEN" ||
                  lastState.phase === "VOTING_CLOSED") && (
                  <div className="vote-choices">
                    {question.choices.map((choice, index) => (
                      <div key={index} className="vote-choice vote-choice--readonly">
                        <span className="vote-choice__letter">{"ABCDEF"[index] ?? index + 1}</span>
                        <span className="vote-choice__text">{choice}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="host-controls">
                <label className="host-duration">
                  投票時間
                  <input
                    type="number"
                    className="input"
                    min={5}
                    max={120}
                    value={durationSec}
                    onChange={(e) => setDurationSec(Number(e.target.value))}
                  />
                  秒
                </label>
                <button
                  className="btn btn--primary btn--icon"
                  disabled={lastState.phase !== "DIAGRAM_SHOWN"}
                  onClick={() => send({ action: "host:openVoting", sessionId, durationSec })}
                >
                  <IconPlay size={15} /> 投票開始
                </button>
                <button
                  className="btn btn--icon"
                  disabled={lastState.phase !== "VOTING_OPEN"}
                  onClick={() => send({ action: "host:closeVoting", sessionId })}
                >
                  <IconStop size={15} /> 投票締切
                </button>
                <button
                  className="btn btn--icon"
                  disabled={lastState.phase !== "VOTING_CLOSED"}
                  onClick={() => send({ action: "host:showResults", sessionId })}
                >
                  <IconChart size={15} /> 投票結果
                </button>
                <button
                  className="btn btn--primary btn--icon"
                  disabled={lastState.phase !== "RESULTS_SHOWN"}
                  onClick={() =>
                    send({
                      action: "host:revealAnswer",
                      sessionId,
                      correctChoiceIndex: question.correctChoiceIndex,
                    })
                  }
                >
                  <IconStar size={15} /> 正解発表
                </button>
                {lastState.phase === "VOTING_OPEN" && lastState.votingEndsAt && (
                  <span className="badge badge--accent">
                    残り {Math.max(0, Math.ceil((lastState.votingEndsAt - Date.now()) / 1000))} 秒
                  </span>
                )}
                {(lastState.phase === "VOTING_OPEN" || lastState.phase === "VOTING_CLOSED") && (
                  <span className="badge badge--muted">投票数 {lastState.totalVotes ?? 0}</span>
                )}
              </div>

              {lastState.tally && (
                <div className="stack gap-2">
                  <h3 className="host-section-title">投票状況（合計 {lastState.totalVotes ?? 0} 票）</h3>
                  <VoteBarChart
                    choices={question.choices}
                    tally={lastState.tally}
                    totalVotes={lastState.totalVotes ?? 0}
                    correctChoiceIndex={lastState.phase === "ANSWER_REVEALED" ? question.correctChoiceIndex : -1}
                  />
                </div>
              )}
            </section>
          )}

          <section className="card">
            <h3 className="section-title host-section-title">
              <IconTrophy size={18} />
              ランキング
            </h3>
            <Leaderboard entries={lastState.leaderboard} />
          </section>
        </main>
      </div>
    </div>
  );
}
