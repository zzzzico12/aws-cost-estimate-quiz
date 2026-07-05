import { useEffect, useState } from "react";
import type { QuizFile } from "@quiz/shared";

let cached: Promise<QuizFile> | null = null;

function loadQuiz(): Promise<QuizFile> {
  if (!cached) {
    cached = fetch("/quiz/quiz.json").then((res) => {
      if (!res.ok) throw new Error(`quiz.json fetch failed: ${res.status}`);
      return res.json() as Promise<QuizFile>;
    });
  }
  return cached;
}

export function useQuiz(): { quiz: QuizFile | null; loading: boolean } {
  const [quiz, setQuiz] = useState<QuizFile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    loadQuiz()
      .then((data) => {
        if (!cancelled) setQuiz(data);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { quiz, loading };
}
