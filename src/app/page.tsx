"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { getCards, getCurrentUser, getDecks, getQuizAttempts, getReviews } from "@/lib/storage";

export default function Home() {
  const [stats, setStats] = useState({ email: null as string | null, deckCount: 0, cardCount: 0, accuracy: 0 });

  useEffect(() => {
    async function load() {
      const user = getCurrentUser();
      const [decks, cards, reviews, quizAttempts] = await Promise.all([
        getDecks(),
        getCards(),
        getReviews(),
        getQuizAttempts(),
      ]);

      const known = reviews.filter((item) => item.result === "known").length;
      const total = reviews.length + quizAttempts.reduce((sum, attempt) => sum + attempt.total, 0);
      const success = known + quizAttempts.reduce((sum, attempt) => sum + attempt.score, 0);

      setStats({
        email: user?.email ?? null,
        deckCount: decks.length,
        cardCount: cards.length,
        accuracy: total > 0 ? Math.round((success / total) * 100) : 0,
      });
    }

    void load();
  }, []);
  const { accuracy, cardCount, deckCount, email } = stats;

  const cards = useMemo(
    () => [
      { title: "Decks", value: deckCount.toString(), hint: "Create and organize sets" },
      { title: "Cards", value: cardCount.toString(), hint: "Vocabulary entries" },
      { title: "Accuracy", value: `${accuracy}%`, hint: "Study + quiz combined" },
    ],
    [accuracy, cardCount, deckCount],
  );

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-zinc-200 bg-white p-6">
        <h1 className="text-3xl font-semibold">WordSprint</h1>
        <p className="mt-2 text-zinc-600">Quizlet-like vocabulary trainer with flashcards, quizzes, and progress tracking.</p>
        <p className="mt-3 text-sm text-zinc-500">{email ? `Signed in as ${email}` : "You are not signed in yet."}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/decks" className="rounded bg-zinc-900 px-4 py-2 text-sm text-white hover:bg-zinc-700">
            Open Decks
          </Link>
          <Link href="/study" className="rounded border border-zinc-300 px-4 py-2 text-sm hover:bg-zinc-100">
            Start Study
          </Link>
          <Link href="/quiz" className="rounded border border-zinc-300 px-4 py-2 text-sm hover:bg-zinc-100">
            Take Quiz
          </Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {cards.map((item) => (
          <article key={item.title} className="rounded-xl border border-zinc-200 bg-white p-5">
            <h2 className="text-sm font-medium text-zinc-500">{item.title}</h2>
            <p className="mt-2 text-3xl font-semibold">{item.value}</p>
            <p className="mt-1 text-sm text-zinc-500">{item.hint}</p>
          </article>
        ))}
      </section>
    </div>
  );
}
