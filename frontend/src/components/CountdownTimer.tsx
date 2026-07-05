import { useEffect, useState } from "react";
import "./CountdownTimer.css";

export function CountdownTimer({ votingEndsAt }: { votingEndsAt: number | null }) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (!votingEndsAt) return;
    const interval = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(interval);
  }, [votingEndsAt]);

  if (!votingEndsAt) return null;

  const remainingMs = Math.max(0, votingEndsAt - now);
  const remainingSec = Math.ceil(remainingMs / 1000);
  const urgent = remainingSec <= 3 && remainingSec > 0;

  return (
    <div className={`countdown ${urgent ? "countdown--urgent" : ""}`}>
      <span className="countdown__value">{remainingSec}</span>
      <span className="countdown__label">秒</span>
    </div>
  );
}
