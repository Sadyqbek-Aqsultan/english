create extension if not exists "pgcrypto";

create table if not exists public.decks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.cards (
  id uuid primary key default gen_random_uuid(),
  deck_id uuid not null references public.decks(id) on delete cascade,
  front_text text not null,
  back_text text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.card_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  card_id uuid not null references public.cards(id) on delete cascade,
  result text not null check (result in ('known', 'unknown')),
  created_at timestamptz not null default now()
);

create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  deck_id uuid not null references public.decks(id) on delete cascade,
  score int not null check (score >= 0),
  total int not null check (total >= 1),
  created_at timestamptz not null default now()
);

alter table public.decks enable row level security;
alter table public.cards enable row level security;
alter table public.card_reviews enable row level security;
alter table public.quiz_attempts enable row level security;

drop policy if exists "decks_owner_all" on public.decks;
create policy "decks_owner_all"
on public.decks
for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "cards_owner_all" on public.cards;
create policy "cards_owner_all"
on public.cards
for all
using (
  exists (
    select 1
    from public.decks d
    where d.id = cards.deck_id and d.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.decks d
    where d.id = cards.deck_id and d.user_id = auth.uid()
  )
);

drop policy if exists "reviews_owner_all" on public.card_reviews;
create policy "reviews_owner_all"
on public.card_reviews
for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "quiz_owner_all" on public.quiz_attempts;
create policy "quiz_owner_all"
on public.quiz_attempts
for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

