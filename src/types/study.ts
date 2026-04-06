export type Deck = {
  id: string;
  title: string;
  createdAt: string;
};

export type Card = {
  id: string;
  deckId: string;
  front: string;
  back: string;
  createdAt: string;
};

export type ReviewResult = "known" | "unknown";

export type ReviewEvent = {
  id: string;
  cardId: string;
  result: ReviewResult;
  createdAt: string;
};

export type QuizAttempt = {
  id: string;
  deckId: string;
  score: number;
  total: number;
  createdAt: string;
};

export type AppUser = {
  email: string;
  loggedInAt: string;
};
