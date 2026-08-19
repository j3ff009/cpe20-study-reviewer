"use client";

import { useEffect, useMemo, useState } from "react";
import { questions, type Question } from "./questions";

type MasteryStatus = "mastered" | "review";
type MasteryMap = Record<number, MasteryStatus>;
type StudyView = "deck" | "library";

const topics = [...new Set(questions.map((question) => question.topic))];
const masteryStorageKey = "cpe20-study-mastery-v2";

function topicCount(topic: string) {
  return questions.filter((question) => question.topic === topic).length;
}

function AnswerBlock({ question }: { question: Question }) {
  return (
    <div className="answer-reveal" aria-live="polite">
      <span className="answer-badge">{String.fromCharCode(65 + question.answer)}</span>
      <div>
        <span className="answer-label">Correct answer</span>
        <strong>{question.options[question.answer]}</strong>
        <p>{question.explanation}</p>
      </div>
    </div>
  );
}

export default function Home() {
  const [view, setView] = useState<StudyView>("deck");
  const [selectedTopic, setSelectedTopic] = useState("All concepts");
  const [position, setPosition] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [mastery, setMastery] = useState<MasteryMap>({});
  const [query, setQuery] = useState("");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(masteryStorageKey);
      if (saved) setMastery(JSON.parse(saved) as MasteryMap);
    } catch {
      window.localStorage.removeItem(masteryStorageKey);
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (hydrated) window.localStorage.setItem(masteryStorageKey, JSON.stringify(mastery));
  }, [mastery, hydrated]);

  const filteredQuestions = useMemo(() => {
    if (selectedTopic === "All concepts") return questions;
    if (selectedTopic === "Needs review") return questions.filter((question) => mastery[question.number] === "review");
    return questions.filter((question) => question.topic === selectedTopic);
  }, [selectedTopic, mastery]);

  const libraryQuestions = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return filteredQuestions.filter((question) => {
      if (!normalizedQuery) return true;
      return `${question.prompt} ${question.options.join(" ")} ${question.explanation}`.toLowerCase().includes(normalizedQuery);
    });
  }, [filteredQuestions, query]);

  const currentQuestion = filteredQuestions[position];
  const masteredCount = Object.values(mastery).filter((value) => value === "mastered").length;
  const reviewCount = Object.values(mastery).filter((value) => value === "review").length;
  const seenCount = Object.keys(mastery).length;
  const masteryPercent = Math.round((masteredCount / questions.length) * 100);

  function chooseTopic(topic: string) {
    setSelectedTopic(topic);
    setPosition(0);
    setRevealed(false);
    setQuery("");
  }

  function move(direction: 1 | -1) {
    if (!filteredQuestions.length) return;
    setPosition((current) => (current + direction + filteredQuestions.length) % filteredQuestions.length);
    setRevealed(false);
  }

  function markQuestion(questionNumber: number, status: MasteryStatus, advance = false) {
    setMastery((current) => ({ ...current, [questionNumber]: status }));
    if (advance && filteredQuestions.length > 1) move(1);
  }

  function shuffleCard() {
    if (filteredQuestions.length < 2) return;
    let next = position;
    while (next === position) next = Math.floor(Math.random() * filteredQuestions.length);
    setPosition(next);
    setRevealed(false);
  }

  function resetMastery() {
    if (window.confirm("Clear all saved mastery and review-again marks?")) {
      setMastery({});
      chooseTopic("All concepts");
    }
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || view !== "deck" || !currentQuestion) return;
      if (event.key === " " && !revealed) {
        event.preventDefault();
        setRevealed(true);
      } else if (event.key === "ArrowRight") {
        move(1);
      } else if (event.key === "ArrowLeft") {
        move(-1);
      } else if (revealed && event.key.toLowerCase() === "m") {
        markQuestion(currentQuestion.number, "mastered", true);
      } else if (revealed && event.key.toLowerCase() === "r") {
        markQuestion(currentQuestion.number, "review", true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  if (!hydrated) {
    return <main className="loading-screen"><span className="brand-mark">C20</span><p>Opening your study reviewer…</p></main>;
  }

  return (
    <main className="study-app">
      <header className="review-nav">
        <a className="brand" href="#study" aria-label="CPE 20 reviewer home">
          <span className="brand-mark">C20</span>
          <span>CPE 20 Study Reviewer</span>
        </a>
        <nav className="view-switcher" aria-label="Study view">
          <button className={view === "deck" ? "active" : ""} onClick={() => setView("deck")}>Study deck</button>
          <button className={view === "library" ? "active" : ""} onClick={() => setView("library")}>Question bank</button>
        </nav>
        <div className="mastery-summary"><strong>{masteredCount}</strong> mastered <span>•</span> {reviewCount} to review</div>
      </header>

      <section className="review-workspace" id="study">
        <aside className="topic-sidebar">
          <p className="eyebrow dark-eyebrow">YOUR STUDY GUIDE</p>
          <h1>Emerging Technologies in CPE</h1>
          <p>Reveal answers, read the explanation, and build a personal review list—no exam timer or pass/fail score.</p>

          <div className="mastery-card">
            <div><span>Mastery progress</span><strong>{masteryPercent}%</strong></div>
            <div className="mastery-track" role="progressbar" aria-label="Mastery progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={masteryPercent}>
              <span style={{ width: `${masteryPercent}%` }} />
            </div>
            <small>{seenCount} of 50 concepts reviewed</small>
          </div>

          <nav className="topic-nav" aria-label="Reviewer topics">
            <button className={`topic-filter ${selectedTopic === "All concepts" ? "active" : ""}`} onClick={() => chooseTopic("All concepts")}><span>All concepts</span><b>50</b></button>
            <button className={`topic-filter review-filter ${selectedTopic === "Needs review" ? "active" : ""}`} onClick={() => chooseTopic("Needs review")}><span>Needs review</span><b>{reviewCount}</b></button>
            {topics.map((topic) => (
              <button className={`topic-filter ${selectedTopic === topic ? "active" : ""}`} onClick={() => chooseTopic(topic)} key={topic}>
                <span>{topic}</span><b>{topicCount(topic)}</b>
              </button>
            ))}
          </nav>

          {seenCount > 0 && <button className="reset-button" onClick={resetMastery}>Reset study progress</button>}
        </aside>

        {view === "deck" ? (
          <div className="study-stage">
            {currentQuestion ? (
              <>
                <div className="stage-heading">
                  <div>
                    <p className="eyebrow dark-eyebrow">CONCEPT {position + 1} OF {filteredQuestions.length}</p>
                    <h2>{selectedTopic}</h2>
                  </div>
                  <div className="stage-tools">
                    <button onClick={shuffleCard} disabled={filteredQuestions.length < 2}>Shuffle</button>
                    <span className={`status-pill ${mastery[currentQuestion.number] ?? "new"}`}>
                      {mastery[currentQuestion.number] === "mastered" ? "Mastered" : mastery[currentQuestion.number] === "review" ? "Review again" : "New"}
                    </span>
                  </div>
                </div>

                <article className={`study-card ${revealed ? "is-revealed" : ""}`}>
                  <div>
                    <div className="card-topline"><span className="card-kicker">Question {currentQuestion.number}</span><span>{currentQuestion.topic}</span></div>
                    <h3>{currentQuestion.prompt}</h3>
                    <div className="study-options" aria-label="Possible answers">
                      {currentQuestion.options.map((option, index) => (
                        <div className={revealed && index === currentQuestion.answer ? "correct" : revealed ? "dimmed" : ""} key={option}>
                          <span>{String.fromCharCode(65 + index)}</span><p>{option}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {!revealed ? (
                    <button className="reveal-button" onClick={() => setRevealed(true)}>Reveal answer & explanation <span>↗</span></button>
                  ) : (
                    <AnswerBlock question={currentQuestion} />
                  )}
                </article>

                <div className="study-actions">
                  <button className="nav-arrow" onClick={() => move(-1)} aria-label="Previous concept">←</button>
                  <button className="review-again" onClick={() => markQuestion(currentQuestion.number, "review", true)} disabled={!revealed}>Review again <kbd>R</kbd></button>
                  <span className="keyboard-hint"><kbd>Space</kbd> reveal</span>
                  <button className="got-it" onClick={() => markQuestion(currentQuestion.number, "mastered", true)} disabled={!revealed}>Got it <kbd>M</kbd></button>
                  <button className="nav-arrow" onClick={() => move(1)} aria-label="Next concept">→</button>
                </div>
              </>
            ) : (
              <div className="empty-state">
                <span>✓</span><h2>Your review list is clear.</h2><p>Mark any concept as “Review again” and it will appear here.</p>
                <button className="primary-button" onClick={() => chooseTopic("All concepts")}>Study all concepts</button>
              </div>
            )}
          </div>
        ) : (
          <div className="library-stage">
            <div className="library-heading">
              <div><p className="eyebrow dark-eyebrow">SEARCHABLE REVIEWER</p><h2>{selectedTopic}</h2></div>
              <label className="search-box"><span aria-hidden="true">⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search concepts…" aria-label="Search concepts" /></label>
            </div>
            <p className="library-count">Showing {libraryQuestions.length} concept{libraryQuestions.length === 1 ? "" : "s"}. Open a card to see the answer and explanation.</p>

            <div className="concept-list">
              {libraryQuestions.map((question) => (
                <details className="concept-item" key={question.number}>
                  <summary>
                    <span className="concept-number">{String(question.number).padStart(2, "0")}</span>
                    <span><small>{question.topic}</small><strong>{question.prompt}</strong></span>
                    <span className={`mini-status ${mastery[question.number] ?? "new"}`}>{mastery[question.number] === "mastered" ? "Mastered" : mastery[question.number] === "review" ? "Review" : "Open"}</span>
                  </summary>
                  <div className="concept-content">
                    <div className="compact-options">
                      {question.options.map((option, index) => <p className={index === question.answer ? "correct" : ""} key={option}><span>{String.fromCharCode(65 + index)}</span>{option}</p>)}
                    </div>
                    <AnswerBlock question={question} />
                    <div className="concept-actions">
                      <button className="review-again" onClick={() => markQuestion(question.number, "review")}>Review again</button>
                      <button className="got-it" onClick={() => markQuestion(question.number, "mastered")}>Mark mastered</button>
                    </div>
                  </div>
                </details>
              ))}
              {libraryQuestions.length === 0 && <div className="no-results"><strong>No matching concepts.</strong><p>Try another search or topic.</p></div>}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
