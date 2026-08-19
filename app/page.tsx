"use client";

import { useEffect, useMemo, useState } from "react";
import { questions } from "./questions";

type Answers = Record<number, number>;
type View = "quiz" | "results";

type SavedSession = {
  queue: number[];
  position: number;
  answers: Answers;
  wrong: number[];
  correct: number;
  streak: number;
  bestStreak: number;
  selected: number | null;
  view: View;
};

const allQuestions = questions.map((_, index) => index);
const storageKey = "cpe20-reviewer-session-v1";

function scoreMessage(percent: number) {
  if (percent >= 90) return "Excellent command of the material.";
  if (percent >= 75) return "Strong work — review a few weak spots.";
  if (percent >= 60) return "Good foundation. A focused retry will help.";
  return "Keep building. Review the explanations and try the missed set.";
}

export default function Home() {
  const [queue, setQueue] = useState<number[]>(allQuestions);
  const [position, setPosition] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [wrong, setWrong] = useState<number[]>([]);
  const [correct, setCorrect] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [view, setView] = useState<View>("quiz");
  const [hydrated, setHydrated] = useState(false);

  const currentIndex = queue[position] ?? queue[0] ?? 0;
  const question = questions[currentIndex];
  const answeredCount = Object.keys(answers).length;
  const progress = view === "results" ? 100 : ((position + (selected !== null ? 1 : 0)) / queue.length) * 100;
  const percent = queue.length ? Math.round((correct / queue.length) * 100) : 0;

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const saved = JSON.parse(raw) as SavedSession;
        if (Array.isArray(saved.queue) && saved.queue.length > 0) {
          setQueue(saved.queue);
          setPosition(Math.min(saved.position, saved.queue.length - 1));
          setAnswers(saved.answers ?? {});
          setWrong(saved.wrong ?? []);
          setCorrect(saved.correct ?? 0);
          setStreak(saved.streak ?? 0);
          setBestStreak(saved.bestStreak ?? 0);
          setSelected(saved.selected ?? null);
          setView(saved.view ?? "quiz");
        }
      }
    } catch {
      window.localStorage.removeItem(storageKey);
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const session: SavedSession = { queue, position, answers, wrong, correct, streak, bestStreak, selected, view };
    window.localStorage.setItem(storageKey, JSON.stringify(session));
  }, [queue, position, answers, wrong, correct, streak, bestStreak, selected, view, hydrated]);

  const topicResults = useMemo(() => {
    const map = new Map<string, { total: number; correct: number }>();
    queue.forEach((questionIndex) => {
      const item = questions[questionIndex];
      const result = map.get(item.topic) ?? { total: 0, correct: 0 };
      result.total += 1;
      if (answers[questionIndex] === item.answer) result.correct += 1;
      map.set(item.topic, result);
    });
    return [...map.entries()]
      .map(([topic, result]) => ({ topic, ...result }))
      .sort((a, b) => a.correct / a.total - b.correct / b.total);
  }, [answers, queue]);

  function answerQuestion(optionIndex: number) {
    if (selected !== null || view !== "quiz") return;
    setSelected(optionIndex);
    setAnswers((current) => ({ ...current, [currentIndex]: optionIndex }));
    if (optionIndex === question.answer) {
      const nextStreak = streak + 1;
      setCorrect((value) => value + 1);
      setStreak(nextStreak);
      setBestStreak((value) => Math.max(value, nextStreak));
    } else {
      setWrong((current) => current.includes(currentIndex) ? current : [...current, currentIndex]);
      setStreak(0);
    }
  }

  function moveNext() {
    if (selected === null) return;
    if (position >= queue.length - 1) {
      setView("results");
      return;
    }
    setPosition((value) => value + 1);
    setSelected(null);
  }

  function skipQuestion() {
    if (selected !== null) return;
    setWrong((current) => current.includes(currentIndex) ? current : [...current, currentIndex]);
    setStreak(0);
    if (position >= queue.length - 1) {
      setView("results");
      return;
    }
    setPosition((value) => value + 1);
  }

  function beginSession(nextQueue: number[]) {
    setQueue(nextQueue.length ? nextQueue : allQuestions);
    setPosition(0);
    setAnswers({});
    setWrong([]);
    setCorrect(0);
    setStreak(0);
    setBestStreak(0);
    setSelected(null);
    setView("quiz");
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (view !== "quiz") return;
      if (selected === null && ["1", "2", "3", "4"].includes(event.key)) {
        answerQuestion(Number(event.key) - 1);
      } else if (selected !== null && event.key === "Enter") {
        moveNext();
      } else if (selected === null && event.key.toLowerCase() === "s") {
        skipQuestion();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  if (!hydrated) {
    return <main className="loading-screen"><span className="brand-mark">C20</span><p>Preparing your reviewer…</p></main>;
  }

  if (view === "results") {
    const missed = [...new Set(wrong)];
    return (
      <main className="results-shell">
        <header className="topbar results-topbar">
          <a className="brand" href="#results" aria-label="CPE 20 reviewer results">
            <span className="brand-mark">C20</span>
            <span>CPE 20 Reviewer</span>
          </a>
          <span className="saved-note">Progress saved on this device</span>
        </header>

        <section className="results-layout" id="results">
          <div className="score-panel">
            <p className="eyebrow results-eyebrow">SESSION COMPLETE</p>
            <div className="score-ring" style={{ "--score": `${percent * 3.6}deg` } as React.CSSProperties}>
              <div><strong>{percent}%</strong><span>{correct} of {queue.length}</span></div>
            </div>
            <h1>{scoreMessage(percent)}</h1>
            <p>You reached a best streak of <strong>{bestStreak}</strong> and have <strong>{missed.length}</strong> question{missed.length === 1 ? "" : "s"} to revisit.</p>
            <div className="result-actions">
              {missed.length > 0 && <button className="primary-button" onClick={() => beginSession(missed)}>Retry missed questions <span>→</span></button>}
              <button className="outline-button" onClick={() => beginSession(allQuestions)}>Restart all 50</button>
            </div>
          </div>

          <div className="review-panel">
            <div className="review-heading">
              <div><p className="eyebrow dark-eyebrow">REVIEW MAP</p><h2>Where to focus next</h2></div>
              <span>{missed.length} missed</span>
            </div>

            <div className="topic-results">
              {topicResults.map((item) => {
                const topicPercent = Math.round((item.correct / item.total) * 100);
                return (
                  <div className="topic-row" key={item.topic}>
                    <div><strong>{item.topic}</strong><span>{item.correct}/{item.total} correct</span></div>
                    <div className="topic-meter"><span style={{ width: `${topicPercent}%` }} /></div>
                    <b>{topicPercent}%</b>
                  </div>
                );
              })}
            </div>

            {missed.length > 0 ? (
              <div className="missed-list">
                <h3>Questions to revisit</h3>
                {missed.map((questionIndex) => {
                  const item = questions[questionIndex];
                  return (
                    <details key={item.number}>
                      <summary><span>Q{item.number}</span>{item.prompt}</summary>
                      <div>
                        <p><strong>Correct answer: {String.fromCharCode(65 + item.answer)}.</strong> {item.options[item.answer]}</p>
                        <p>{item.explanation}</p>
                      </div>
                    </details>
                  );
                })}
              </div>
            ) : (
              <div className="perfect-note"><strong>Perfect score.</strong><p>You answered every question correctly.</p></div>
            )}
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="reviewer-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="CPE 20 reviewer home">
          <span className="brand-mark">C20</span>
          <span>CPE 20 Reviewer</span>
        </a>
        <div className="header-progress">
          <span>Question {position + 1} of {queue.length}</span>
          <div className="progress-track" role="progressbar" aria-label="Quiz progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)}>
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>
        </div>
      </header>

      <section className="quiz-layout" id="top">
        <aside className="study-rail">
          <p className="eyebrow">LONG QUIZ · PRELIM</p>
          <h1>Emerging Technologies in CPE</h1>
          <p className="rail-copy">A focused reviewer built from the 50 questions in your CPE 20 course document.</p>
          <dl className="session-stats">
            <div><dt>Answered</dt><dd>{answeredCount}</dd></div>
            <div><dt>Correct</dt><dd>{correct}</dd></div>
            <div><dt>Streak</dt><dd>{streak}</dd></div>
          </dl>
          <div className="shortcut-note">
            <span><kbd>1–4</kbd> answer</span>
            <span><kbd>Enter</kbd> next</span>
            <span><kbd>S</kbd> skip</span>
          </div>
        </aside>

        <article className="question-card" key={currentIndex}>
          <div className="question-meta">
            <span>Question {question.number}</span>
            <span>{question.topic}</span>
          </div>
          <h2>{question.prompt}</h2>
          <div className="answer-list" role="radiogroup" aria-label="Answer choices">
            {question.options.map((option, index) => {
              const isSelected = selected === index;
              const isCorrect = index === question.answer;
              const className = selected === null
                ? "answer-option"
                : isCorrect
                  ? "answer-option correct"
                  : isSelected
                    ? "answer-option incorrect"
                    : "answer-option muted";
              return (
                <button
                  className={className}
                  key={option}
                  onClick={() => answerQuestion(index)}
                  role="radio"
                  aria-checked={isSelected}
                  disabled={selected !== null}
                >
                  <span className="answer-letter">{String.fromCharCode(65 + index)}</span>
                  <span>{option}</span>
                </button>
              );
            })}
          </div>

          {selected !== null && (
            <div className={selected === question.answer ? "feedback correct-feedback" : "feedback incorrect-feedback"} aria-live="polite">
              <strong>{selected === question.answer ? "Exactly right." : `The correct answer is ${String.fromCharCode(65 + question.answer)}.`}</strong>
              <p>{question.explanation}</p>
            </div>
          )}

          <footer className="card-actions">
            <button className="text-button" type="button" onClick={skipQuestion} disabled={selected !== null}>Skip for now</button>
            <span className="question-count-mobile">{position + 1} / {queue.length}</span>
            <button className="primary-button" type="button" onClick={moveNext} disabled={selected === null}>
              {position === queue.length - 1 ? "See results" : "Next question"} <span>→</span>
            </button>
          </footer>
        </article>
      </section>
    </main>
  );
}
