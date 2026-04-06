"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { addQuizAttempt, getCardsByDeck, getCurrentUser, getDecks } from "@/lib/storage";
import { Card, Deck } from "@/types/study";

type Question = {
  cardId: string;
  prompt: string;
  options: string[];
  answer: string;
};

function shuffle<T>(list: T[]) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export default function QuizPage() {
  const router = useRouter();
  const [decks, setDecks] = useState<Deck[]>([]);
  const [selectedDeckId, setSelectedDeckId] = useState("");
  const [deckCards, setDeckCards] = useState<Card[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    async function initialize() {
      if (!getCurrentUser()) {
        router.replace("/login");
        return;
      }
      const loadedDecks = await getDecks();
      setDecks(loadedDecks);
      const firstDeckId = loadedDecks[0]?.id ?? "";
      setSelectedDeckId(firstDeckId);
      setDeckCards(firstDeckId ? await getCardsByDeck(firstDeckId) : []);
    }
    void initialize();
  }, [router]);

  useEffect(() => {
    async function loadCards() {
      if (!selectedDeckId) {
        setDeckCards([]);
        return;
      }
      setDeckCards(await getCardsByDeck(selectedDeckId));
    }
    void loadCards();
  }, [selectedDeckId]);

  function startQuiz() {
    if (deckCards.length < 2) return;

    const picked = shuffle(deckCards).slice(0, Math.min(10, deckCards.length));
    const generated = picked.map((card) => {
      const wrongOptions = shuffle(deckCards.filter((item) => item.id !== card.id))
        .slice(0, 3)
        .map((item) => item.back);
      return {
        cardId: card.id,
        prompt: card.front,
        options: shuffle([card.back, ...wrongOptions]),
        answer: card.back,
      } satisfies Question;
    });

    setQuestions(generated);
    setIndex(0);
    setScore(0);
    setDone(false);
  }

  function choose(option: string) {
    const current = questions[index];
    if (!current) return;

    const nextScore = option === current.answer ? score + 1 : score;
    if (index + 1 >= questions.length) {
      setScore(nextScore);
      setDone(true);
      void addQuizAttempt(selectedDeckId, nextScore, questions.length);
      return;
    }

    setScore(nextScore);
    setIndex((prev) => prev + 1);
  }

  const current = questions[index];

  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-zinc-200 bg-white p-4">
        <h1 className="text-2xl font-semibold">Quiz Mode</h1>
        <p className="mt-1 text-sm text-zinc-600">Multiple choice questions based on your cards.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <select
            className="rounded border border-zinc-300 px-3 py-2 text-sm"
            value={selectedDeckId}
            onChange={(event) => setSelectedDeckId(event.target.value)}
          >
            {decks.length === 0 ? <option value="">No decks</option> : null}
            {decks.map((deck) => (
              <option key={deck.id} value={deck.id}>
                {deck.title}
              </option>
            ))}
          </select>
          <button onClick={startQuiz} className="rounded bg-zinc-900 px-4 py-2 text-sm text-white hover:bg-zinc-700">
            Start Quiz
          </button>
        </div>
      </section>

      <section className="rounded-xl border border-zinc-200 bg-white p-5">
        {deckCards.length < 2 ? (
          <p className="text-zinc-600">Need at least 2 cards in selected deck.</p>
        ) : null}
        {questions.length === 0 && deckCards.length >= 2 ? (
          <p className="text-zinc-600">Press Start Quiz to begin.</p>
        ) : null}

        {done ? (
          <div className="space-y-2">
            <h2 className="text-xl font-semibold">Result</h2>
            <p className="text-zinc-700">
              Score: {score} / {questions.length}
            </p>
            <button onClick={startQuiz} className="rounded border border-zinc-300 px-3 py-2 text-sm hover:bg-zinc-100">
              Retry
            </button>
          </div>
        ) : current ? (
          <div className="space-y-4">
            <p className="text-sm text-zinc-500">
              Question {index + 1} / {questions.length}
            </p>
            <h2 className="text-2xl font-semibold">{current.prompt}</h2>
            <div className="grid gap-2 sm:grid-cols-2">
              {current.options.map((option) => (
                <button
                  key={option}
                  onClick={() => choose(option)}
                  className="rounded border border-zinc-300 px-3 py-2 text-left text-sm hover:bg-zinc-100"
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
