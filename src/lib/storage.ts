import { AppUser, Card, Deck, QuizAttempt, ReviewEvent, ReviewResult } from "@/types/study";
import { getSupabaseClient } from "@/lib/supabase";

const KEYS = {
  user: "quizlet_clone_user",
  decks: "quizlet_clone_decks",
  cards: "quizlet_clone_cards",
  reviews: "quizlet_clone_reviews",
  quizAttempts: "quizlet_clone_quiz_attempts",
} as const;

function nowIso() {
  return new Date().toISOString();
}

function generateId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}_${Math.random().toString(36).slice(2)}`;
}

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  const raw = localStorage.getItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T) {
  if (typeof window === "undefined") return;
  localStorage.setItem(key, JSON.stringify(value));
}

export function getCurrentUser() {
  return readJson<AppUser | null>(KEYS.user, null);
}

export function setCurrentUser(email: string) {
  writeJson(KEYS.user, { email, loggedInAt: nowIso() } satisfies AppUser);
}

export function clearCurrentUser() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(KEYS.user);
}

async function getSupabaseUserId() {
  const client = getSupabaseClient();
  if (!client) return null;
  const { data } = await client.auth.getUser();
  return data.user?.id ?? null;
}

function getLocalDecks() {
  return readJson<Deck[]>(KEYS.decks, []);
}

function getLocalCards() {
  return readJson<Card[]>(KEYS.cards, []);
}

function getLocalReviews() {
  return readJson<ReviewEvent[]>(KEYS.reviews, []);
}

function getLocalQuizAttempts() {
  return readJson<QuizAttempt[]>(KEYS.quizAttempts, []);
}

export async function signOutEverywhere() {
  const client = getSupabaseClient();
  if (client) {
    await client.auth.signOut();
  }
  clearCurrentUser();
}

export async function getDecks() {
  const client = getSupabaseClient();
  const userId = await getSupabaseUserId();
  if (!client || !userId) return getLocalDecks();

  const { data, error } = await client
    .from("decks")
    .select("id,title,created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error || !data) return getLocalDecks();

  return data.map((deck) => ({
    id: deck.id as string,
    title: deck.title as string,
    createdAt: deck.created_at as string,
  }));
}

export async function addDeck(title: string) {
  const cleanedTitle = title.trim();
  const client = getSupabaseClient();
  const userId = await getSupabaseUserId();
  if (!client || !userId) {
    const decks = getLocalDecks();
    const deck: Deck = { id: generateId(), title: cleanedTitle, createdAt: nowIso() };
    writeJson(KEYS.decks, [deck, ...decks]);
    return deck;
  }

  const payload = { user_id: userId, title: cleanedTitle };
  const { data, error } = await client.from("decks").insert(payload).select("id,title,created_at").single();
  if (error || !data) {
    const deck: Deck = { id: generateId(), title: cleanedTitle, createdAt: nowIso() };
    writeJson(KEYS.decks, [deck, ...getLocalDecks()]);
    return deck;
  }

  return { id: data.id as string, title: data.title as string, createdAt: data.created_at as string };
}

export async function deleteDeck(deckId: string) {
  const client = getSupabaseClient();
  const userId = await getSupabaseUserId();
  if (!client || !userId) {
    writeJson(
      KEYS.decks,
      getLocalDecks().filter((deck) => deck.id !== deckId),
    );
    writeJson(
      KEYS.cards,
      getLocalCards().filter((card) => card.deckId !== deckId),
    );
    return;
  }

  await client.from("decks").delete().eq("id", deckId).eq("user_id", userId);
}

export async function getCards() {
  const client = getSupabaseClient();
  const userId = await getSupabaseUserId();
  if (!client || !userId) return getLocalCards();

  const { data, error } = await client
    .from("cards")
    .select("id,deck_id,front_text,back_text,created_at,decks!inner(user_id)")
    .eq("decks.user_id", userId)
    .order("created_at", { ascending: false });
  if (error || !data) return getLocalCards();

  return data.map((card) => ({
    id: card.id as string,
    deckId: card.deck_id as string,
    front: card.front_text as string,
    back: card.back_text as string,
    createdAt: card.created_at as string,
  }));
}

export async function getCardsByDeck(deckId: string) {
  const client = getSupabaseClient();
  const userId = await getSupabaseUserId();
  if (!client || !userId) return getLocalCards().filter((card) => card.deckId === deckId);

  const { data, error } = await client
    .from("cards")
    .select("id,deck_id,front_text,back_text,created_at,decks!inner(user_id)")
    .eq("deck_id", deckId)
    .eq("decks.user_id", userId)
    .order("created_at", { ascending: false });
  if (error || !data) return getLocalCards().filter((card) => card.deckId === deckId);

  return data.map((card) => ({
    id: card.id as string,
    deckId: card.deck_id as string,
    front: card.front_text as string,
    back: card.back_text as string,
    createdAt: card.created_at as string,
  }));
}

export async function addCard(deckId: string, front: string, back: string) {
  const cleanedFront = front.trim();
  const cleanedBack = back.trim();
  const client = getSupabaseClient();
  const userId = await getSupabaseUserId();
  if (!client || !userId) {
    const cards = getLocalCards();
    const card: Card = {
      id: generateId(),
      deckId,
      front: cleanedFront,
      back: cleanedBack,
      createdAt: nowIso(),
    };
    writeJson(KEYS.cards, [card, ...cards]);
    return card;
  }

  const { data, error } = await client
    .from("cards")
    .insert({ deck_id: deckId, front_text: cleanedFront, back_text: cleanedBack })
    .select("id,deck_id,front_text,back_text,created_at")
    .single();
  if (error || !data) {
    const card: Card = {
      id: generateId(),
      deckId,
      front: cleanedFront,
      back: cleanedBack,
      createdAt: nowIso(),
    };
    writeJson(KEYS.cards, [card, ...getLocalCards()]);
    return card;
  }

  return {
    id: data.id as string,
    deckId: data.deck_id as string,
    front: data.front_text as string,
    back: data.back_text as string,
    createdAt: data.created_at as string,
  };
}

export async function updateCard(cardId: string, front: string, back: string) {
  const cleanedFront = front.trim();
  const cleanedBack = back.trim();
  const client = getSupabaseClient();
  const userId = await getSupabaseUserId();
  if (!client || !userId) {
    writeJson(
      KEYS.cards,
      getLocalCards().map((card) => (card.id === cardId ? { ...card, front: cleanedFront, back: cleanedBack } : card)),
    );
    return;
  }

  await client
    .from("cards")
    .update({ front_text: cleanedFront, back_text: cleanedBack })
    .eq("id", cardId)
    .in("deck_id", (await getDecks()).map((deck) => deck.id));
}

export async function deleteCard(cardId: string) {
  const client = getSupabaseClient();
  const userId = await getSupabaseUserId();
  if (!client || !userId) {
    writeJson(
      KEYS.cards,
      getLocalCards().filter((card) => card.id !== cardId),
    );
    return;
  }

  await client
    .from("cards")
    .delete()
    .eq("id", cardId)
    .in("deck_id", (await getDecks()).map((deck) => deck.id));
}

export async function addReview(cardId: string, result: ReviewResult) {
  const client = getSupabaseClient();
  const userId = await getSupabaseUserId();
  if (!client || !userId) {
    const reviews = getLocalReviews();
    const review: ReviewEvent = { id: generateId(), cardId, result, createdAt: nowIso() };
    writeJson(KEYS.reviews, [review, ...reviews]);
    return;
  }

  await client.from("card_reviews").insert({ user_id: userId, card_id: cardId, result });
}

export async function getReviews() {
  const client = getSupabaseClient();
  const userId = await getSupabaseUserId();
  if (!client || !userId) return getLocalReviews();

  const { data, error } = await client
    .from("card_reviews")
    .select("id,card_id,result,created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error || !data) return getLocalReviews();

  return data.map((review) => ({
    id: review.id as string,
    cardId: review.card_id as string,
    result: review.result as ReviewResult,
    createdAt: review.created_at as string,
  }));
}

export async function addQuizAttempt(deckId: string, score: number, total: number) {
  const client = getSupabaseClient();
  const userId = await getSupabaseUserId();
  if (!client || !userId) {
    const attempts = getLocalQuizAttempts();
    const attempt: QuizAttempt = { id: generateId(), deckId, score, total, createdAt: nowIso() };
    writeJson(KEYS.quizAttempts, [attempt, ...attempts]);
    return;
  }
  await client.from("quiz_attempts").insert({ user_id: userId, deck_id: deckId, score, total });
}

export async function getQuizAttempts() {
  const client = getSupabaseClient();
  const userId = await getSupabaseUserId();
  if (!client || !userId) return getLocalQuizAttempts();

  const { data, error } = await client
    .from("quiz_attempts")
    .select("id,deck_id,score,total,created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error || !data) return getLocalQuizAttempts();

  return data.map((attempt) => ({
    id: attempt.id as string,
    deckId: attempt.deck_id as string,
    score: attempt.score as number,
    total: attempt.total as number,
    createdAt: attempt.created_at as string,
  }));
}
