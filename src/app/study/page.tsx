"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { addReview, getCardsByDeck, getCurrentUser, getDecks } from "@/lib/storage";
import { Card, Deck } from "@/types/study";

export default function StudyPage() {
  const router = useRouter();
  const [decks, setDecks] = useState<Deck[]>([]);
  const [selectedDeckId, setSelectedDeckId] = useState("");
  const [cards, setCards] = useState<Card[]>([]);
  const [index, setIndex] = useState(0);
  const [showBack, setShowBack] = useState(false);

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
      setCards(firstDeckId ? await getCardsByDeck(firstDeckId) : []);
    }
    void initialize();
  }, [router]);

  useEffect(() => {
    async function loadCards() {
      if (!selectedDeckId) {
        setCards([]);
        return;
      }
      setCards(await getCardsByDeck(selectedDeckId));
    }
    void loadCards();
  }, [selectedDeckId]);

  const card = cards[index];

  async function mark(result: "known" | "unknown") {
    if (!card) return;
    await addReview(card.id, result);
    setShowBack(false);
    setIndex((prev) => (prev + 1 >= cards.length ? 0 : prev + 1));
  }

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-zinc-200 bg-white p-4">
        <h1 className="text-2xl font-semibold">Study Mode</h1>
        <p className="mt-1 text-sm text-zinc-600">Flip cards, then mark if you knew the answer.</p>
        <div className="mt-4">
          <select
            className="rounded border border-zinc-300 px-3 py-2 text-sm"
            value={selectedDeckId}
            onChange={(event) => {
              setSelectedDeckId(event.target.value);
              setIndex(0);
              setShowBack(false);
            }}
          >
            {decks.length === 0 ? <option value="">No decks</option> : null}
            {decks.map((deck) => (
              <option key={deck.id} value={deck.id}>
                {deck.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      <section className="rounded-xl border border-zinc-200 bg-white p-6">
        {!card ? (
          <p className="text-zinc-600">Add cards in Decks page first.</p>
        ) : (
          <div className="space-y-5">
            <p className="text-sm text-zinc-500">
              Card {index + 1} / {cards.length}
            </p>
            <div className="min-h-32 rounded border border-zinc-300 p-6">
              <p className="text-sm text-zinc-500">{showBack ? "Back" : "Front"}</p>
              <p className="mt-2 text-2xl font-semibold">{showBack ? card.back : card.front}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => setShowBack((prev) => !prev)} className="rounded border border-zinc-300 px-3 py-2 text-sm hover:bg-zinc-100">
                {showBack ? "Show Front" : "Flip Card"}
              </button>
              <button onClick={() => mark("known")} className="rounded bg-emerald-600 px-3 py-2 text-sm text-white hover:bg-emerald-500">
                I knew it
              </button>
              <button onClick={() => mark("unknown")} className="rounded bg-rose-600 px-3 py-2 text-sm text-white hover:bg-rose-500">
                I missed it
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
