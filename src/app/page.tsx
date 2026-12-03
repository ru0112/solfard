"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSupabaseClient } from "@/lib/supabase";

export default function HomePage() {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  async function createRoom() {
    setCreating(true);
    setError("");

    try {
      const supabase = getSupabaseClient();
      const roomId = crypto.randomUUID();
      const { error: insertError } = await supabase.from("rooms").insert({
        id: roomId,
        room_code: crypto.randomUUID(),
      });

      if (insertError) {
        throw insertError;
      }

      router.push(`/rooms/${roomId}`);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "ルームを作成できませんでした。設定を確認して再度お試しください。",
      );
      setCreating(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-7">
        <Link href="/" className="text-xl font-bold tracking-tight">
          solfard<span className="text-lime-600">.</span>
        </Link>
        <span className="text-sm text-stone-500">音楽を、ひとつの場所に。</span>
      </header>

      <section className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 pb-24">
        <p className="mb-5 text-sm font-semibold uppercase tracking-[0.2em] text-lime-700">
          Your music, in sync
        </p>
        <h1 className="max-w-3xl text-5xl font-semibold leading-[1.12] tracking-tight sm:text-7xl">
          楽譜と音源を、
          <br />
          <span className="text-lime-700">ひとつのルームに。</span>
        </h1>
        <p className="mt-7 max-w-xl text-base leading-7 text-stone-600 sm:text-lg">
          バンドの練習に必要な楽譜と音源をまとめて、すぐに共有。アカウント登録なしで始められます。
        </p>

        <div className="mt-10">
          <button
            type="button"
            onClick={createRoom}
            disabled={creating}
            className="rounded-full bg-stone-900 px-7 py-4 text-base font-semibold text-white transition hover:bg-lime-800 disabled:cursor-wait disabled:opacity-60"
          >
            {creating ? "ルームを作成中…" : "バンドを作成"}
            {!creating && <span aria-hidden="true" className="ml-3">↗</span>}
          </button>
          {error && (
            <p role="alert" className="mt-4 max-w-xl text-sm text-red-700">
              {error}
            </p>
          )}
        </div>
      </section>

      <footer className="mx-auto w-full max-w-6xl px-6 pb-7 text-sm text-stone-500">
        楽譜と音源があれば、セッションの準備はできている。
      </footer>
    </main>
  );
}
