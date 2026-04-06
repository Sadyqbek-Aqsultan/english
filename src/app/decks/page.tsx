"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { addCard, addDeck, deleteCard, deleteDeck, getCardsByDeck, getCurrentUser, getDecks, updateCard } from "@/lib/storage";
import { Card, Deck } from "@/types/study";

export default function DecksPage() {
  const router = useRouter();
  const [decks, setDecks] = useState<Deck[]>([]);
  const [cards, setCards] = useState<Card[]>([]);
  const [selectedDeckId, setSelectedDeckId] = useState("");
  const [deckTitle, setDeckTitle] = useState("");
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [editingCardId, setEditingCardId] = useState("");
  const [editFront, setEditFront] = useState("");
  const [editBack, setEditBack] = useState("");

  const reload = useCallback(async (nextDeckId?: string) => {
    const allDecks = await getDecks();
    setDecks(allDecks);
    const resolvedDeckId = nextDeckId ?? (allDecks.some((d) => d.id === selectedDeckId) ? selectedDeckId : (allDecks[0]?.id ?? ""));
    setSelectedDeckId(resolvedDeckId);
    setCards(resolvedDeckId ? await getCardsByDeck(resolvedDeckId) : []);
  }, [selectedDeckId]);

  useEffect(() => {
    async function initialize() {
      if (!getCurrentUser()) {
        router.replace("/login");
        return;
      }
      await reload();
    }
    void initialize();
  }, [reload, router]);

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

  async function onCreateDeck(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = deckTitle.trim();
    if (!title) return;
    const deck = await addDeck(title);
    setDeckTitle("");
    await reload(deck.id);
  }

  async function onCreateCard(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedDeckId) return;
    if (!front.trim() || !back.trim()) return;
    await addCard(selectedDeckId, front, back);
    setFront("");
    setBack("");
    await reload(selectedDeckId);
  }

  async function onDeleteDeck() {
    if (!selectedDeckId) return;
    await deleteDeck(selectedDeckId);
    await reload();
  }

  async function onSaveEdit() {
    if (!editingCardId || !editFront.trim() || !editBack.trim()) return;
    await updateCard(editingCardId, editFront, editBack);
    setEditingCardId("");
    setEditFront("");
    setEditBack("");
    await reload(selectedDeckId);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
      <aside className="space-y-4 rounded-xl border border-zinc-200 bg-white p-4">
        <h1 className="text-xl font-semibold">Decks</h1>
        <form onSubmit={onCreateDeck} className="space-y-2">
          <input
            value={deckTitle}
            onChange={(event) => setDeckTitle(event.target.value)}
            placeholder="New deck title"
            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
          />
          <button className="w-full rounded bg-zinc-900 px-3 py-2 text-sm text-white">Create Deck</button>
        </form>
        <div className="space-y-2">
          {decks.length === 0 ? <p className="text-sm text-zinc-500">No decks yet.</p> : null}
          {decks.map((deck) => (
            <button
              key={deck.id}
              onClick={() => setSelectedDeckId(deck.id)}
              className={`w-full rounded px-3 py-2 text-left text-sm ${
                selectedDeckId === deck.id ? "bg-zinc-900 text-white" : "bg-zinc-100 text-zinc-800 hover:bg-zinc-200"
              }`}
            >
              {deck.title}
            </button>
          ))}
        </div>
        {selectedDeckId ? (
          <button onClick={onDeleteDeck} className="w-full rounded border border-rose-300 px-3 py-2 text-sm text-rose-700 hover:bg-rose-50">
            Delete Selected Deck
          </button>
        ) : null}
      </aside>

      <section className="space-y-4 rounded-xl border border-zinc-200 bg-white p-4">
        <h2 className="text-xl font-semibold">Cards</h2>
        {!selectedDeckId ? (
          <p className="text-sm text-zinc-500">Create and select a deck first.</p>
        ) : (
          <>
            <form onSubmit={onCreateCard} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
              <input
                value={front}
                onChange={(event) => setFront(event.target.value)}
                placeholder="Front (word)"
                className="rounded border border-zinc-300 px-3 py-2 text-sm"
              />
              <input
                value={back}
                onChange={(event) => setBack(event.target.value)}
                placeholder="Back (translation)"
                className="rounded border border-zinc-300 px-3 py-2 text-sm"
              />
              <button className="rounded bg-zinc-900 px-3 py-2 text-sm text-white">Add Card</button>
            </form>
            <div className="space-y-2">
              {cards.length === 0 ? <p className="text-sm text-zinc-500">No cards in this deck.</p> : null}
              {cards.map((card) => (
                <article key={card.id} className="flex items-center justify-between rounded border border-zinc-200 p-3">
                  {editingCardId === card.id ? (
                    <div className="w-full space-y-2">
                      <div className="grid gap-2 sm:grid-cols-2">
                        <input
                          value={editFront}
                          onChange={(event) => setEditFront(event.target.value)}
                          className="rounded border border-zinc-300 px-3 py-2 text-sm"
                        />
                        <input
                          value={editBack}
                          onChange={(event) => setEditBack(event.target.value)}
                          className="rounded border border-zinc-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <div className="flex gap-2">
                        <button onClick={onSaveEdit} className="rounded bg-zinc-900 px-2 py-1 text-xs text-white">
                          Save
                        </button>
                        <button
                          onClick={() => {
                            setEditingCardId("");
                            setEditFront("");
                            setEditBack("");
                          }}
                          className="rounded border border-zinc-300 px-2 py-1 text-xs hover:bg-zinc-100"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div>
                        <p className="font-medium">{card.front}</p>
                        <p className="text-sm text-zinc-600">{card.back}</p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            setEditingCardId(card.id);
                            setEditFront(card.front);
                            setEditBack(card.back);
                          }}
                          className="rounded border border-zinc-300 px-2 py-1 text-xs hover:bg-zinc-100"
                        >
                          Edit
                        </button>
                        <button
                          onClick={async () => {
                            await deleteCard(card.id);
                            await reload(selectedDeckId);
                          }}
                          className="rounded border border-zinc-300 px-2 py-1 text-xs hover:bg-zinc-100"
                        >
                          Delete
                        </button>
                      </div>
                    </>
                  )}
                </article>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
