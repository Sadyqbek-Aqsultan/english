"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getCurrentUser, getQuizAttempts, getReviews } from "@/lib/storage";

function getDateKey(isoDate: string) {
  return isoDate.slice(0, 10);
}

export default function ProgressPage() {
  const router = useRouter();
  const hasUser = typeof window !== "undefined" ? Boolean(getCurrentUser()) : false;
  const [data, setData] = useState({
    known: 0,
    unknown: 0,
    quizCount: 0,
    accuracy: 0,
    recent: [] as Array<[string, number]>,
  });

  useEffect(() => {
    async function load() {
      if (!getCurrentUser()) {
        router.replace("/login");
        return;
      }

      const [reviews, attempts] = await Promise.all([getReviews(), getQuizAttempts()]);

      const known = reviews.filter((item) => item.result === "known").length;
      const unknown = reviews.length - known;
      const quizCorrect = attempts.reduce((sum, item) => sum + item.score, 0);
      const quizTotal = attempts.reduce((sum, item) => sum + item.total, 0);
      const accuracy = quizTotal + reviews.length > 0 ? Math.round(((quizCorrect + known) / (quizTotal + reviews.length)) * 100) : 0;

      const dayMap = new Map<string, number>();
      reviews.forEach((item) => {
        const key = getDateKey(item.createdAt);
        dayMap.set(key, (dayMap.get(key) ?? 0) + 1);
      });
      attempts.forEach((item) => {
        const key = getDateKey(item.createdAt);
        dayMap.set(key, (dayMap.get(key) ?? 0) + item.total);
      });

      const recent = Array.from(dayMap.entries())
        .sort((a, b) => b[0].localeCompare(a[0]))
        .slice(0, 7);

      setData({
        known,
        unknown,
        quizCount: attempts.length,
        accuracy,
        recent,
      });
    }
    void load();
  }, [router]);

  if (!hasUser) return null;

  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-zinc-200 bg-white p-4">
        <h1 className="text-2xl font-semibold">Progress</h1>
        <p className="mt-1 text-sm text-zinc-600">Track your learning consistency and results.</p>
      </section>

      <section className="grid gap-3 sm:grid-cols-4">
        <article className="rounded-xl border border-zinc-200 bg-white p-4">
          <h2 className="text-xs uppercase tracking-wide text-zinc-500">Known</h2>
          <p className="mt-2 text-2xl font-semibold">{data.known}</p>
        </article>
        <article className="rounded-xl border border-zinc-200 bg-white p-4">
          <h2 className="text-xs uppercase tracking-wide text-zinc-500">Unknown</h2>
          <p className="mt-2 text-2xl font-semibold">{data.unknown}</p>
        </article>
        <article className="rounded-xl border border-zinc-200 bg-white p-4">
          <h2 className="text-xs uppercase tracking-wide text-zinc-500">Quiz Attempts</h2>
          <p className="mt-2 text-2xl font-semibold">{data.quizCount}</p>
        </article>
        <article className="rounded-xl border border-zinc-200 bg-white p-4">
          <h2 className="text-xs uppercase tracking-wide text-zinc-500">Accuracy</h2>
          <p className="mt-2 text-2xl font-semibold">{data.accuracy}%</p>
        </article>
      </section>

      <section className="rounded-xl border border-zinc-200 bg-white p-4">
        <h2 className="text-lg font-semibold">Last 7 active days</h2>
        <div className="mt-3 space-y-2">
          {data.recent.length === 0 ? <p className="text-sm text-zinc-500">No activity yet.</p> : null}
          {data.recent.map(([day, count]) => (
            <div key={day} className="flex items-center justify-between rounded border border-zinc-200 px-3 py-2 text-sm">
              <span>{day}</span>
              <span>{count} answers</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
