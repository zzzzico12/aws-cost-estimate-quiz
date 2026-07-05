export type Phase =
  | "IDLE"
  | "DIAGRAM_SHOWN"
  | "VOTING_OPEN"
  | "VOTING_CLOSED"
  | "RESULTS_SHOWN"
  | "ANSWER_REVEALED";

export type Role = "host" | "viewer";

export interface HostSetQuestion {
  action: "host:setQuestion";
  sessionId: string;
  questionIndex: number;
}

export interface HostOpenVoting {
  action: "host:openVoting";
  sessionId: string;
  durationSec: number;
}

export interface HostCloseVoting {
  action: "host:closeVoting";
  sessionId: string;
}

export interface HostShowResults {
  action: "host:showResults";
  sessionId: string;
}

export interface HostRevealAnswer {
  action: "host:revealAnswer";
  sessionId: string;
  correctChoiceIndex: number;
}

export interface HostResetSession {
  action: "host:resetSession";
  sessionId: string;
}

export interface ViewerVote {
  action: "viewer:vote";
  sessionId: string;
  questionIndex: number;
  choiceIndex: number;
}

export interface ClientSync {
  action: "client:sync";
  sessionId: string;
}

export interface HostGetQrCode {
  action: "host:getQrCode";
  sessionId: string;
  url: string;
}

export type ClientMessage =
  | HostSetQuestion
  | HostOpenVoting
  | HostCloseVoting
  | HostShowResults
  | HostRevealAnswer
  | HostResetSession
  | ViewerVote
  | ClientSync
  | HostGetQrCode;

export interface LeaderboardEntry {
  displayName: string;
  correctCount: number;
}

export interface StateMessage {
  type: "state";
  sessionId: string;
  phase: Phase;
  questionIndex: number;
  correctChoiceIndex: number | null;
  tally: Record<string, number> | null;
  totalVotes: number | null;
  viewerCount: number | null;
  votingEndsAt: number | null;
  leaderboard: LeaderboardEntry[];
}

export interface ErrorMessage {
  type: "error";
  message: string;
}

export interface QrCodeMessage {
  type: "qrCode";
  shortUrl: string;
  qrBase64: string;
}

export type ServerMessage = StateMessage | ErrorMessage | QrCodeMessage;
