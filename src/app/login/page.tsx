"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseClient } from "@/lib/supabase";
import { getCurrentUser, setCurrentUser } from "@/lib/storage";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [supabaseEnabled] = useState(() => (typeof window === "undefined" ? false : Boolean(getSupabaseClient())));

  useEffect(() => {
    if (getCurrentUser()) {
      router.replace("/");
    }
  }, [router]);

  const canSubmit = useMemo(() => Boolean(email.trim() && password.trim()), [email, password]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const client = getSupabaseClient();
      if (client) {
        const { error: signInError } = await client.auth.signInWithPassword({
          email: email.trim(),
          password: password.trim(),
        });

        if (signInError) {
          const { error: signUpError } = await client.auth.signUp({
            email: email.trim(),
            password: password.trim(),
          });
          if (signUpError) throw signUpError;
        }
      }

      setCurrentUser(email.trim());
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md rounded-xl border border-zinc-200 bg-white p-6">
      <h1 className="text-2xl font-semibold">Sign in</h1>
      <p className="mt-2 text-sm text-zinc-600">Use email + password. If account does not exist, it will be created automatically.</p>
      {!supabaseEnabled ? (
        <p className="mt-3 rounded bg-amber-100 px-3 py-2 text-xs text-amber-900">
          Supabase env vars are missing, using local-only auth session.
        </p>
      ) : null}
      <form onSubmit={onSubmit} className="mt-5 space-y-4">
        <label className="block space-y-1">
          <span className="text-sm font-medium">Email</span>
          <input
            type="email"
            className="w-full rounded border border-zinc-300 px-3 py-2 outline-none focus:border-zinc-900"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-medium">Password</span>
          <input
            type="password"
            className="w-full rounded border border-zinc-300 px-3 py-2 outline-none focus:border-zinc-900"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            minLength={6}
          />
        </label>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <button
          type="submit"
          className="w-full rounded bg-zinc-900 px-4 py-2 text-white disabled:cursor-not-allowed disabled:opacity-60"
          disabled={!canSubmit || isLoading}
        >
          {isLoading ? "Please wait..." : "Continue"}
        </button>
      </form>
    </div>
  );
}
