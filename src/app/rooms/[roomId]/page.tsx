"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams } from "next/navigation";
import type { Database } from "@/lib/database.types";
import { getSupabaseClient } from "@/lib/supabase";

const PdfPreview = dynamic(() => import("@/components/pdf-preview"), {
  ssr: false,
  loading: () => <p className="py-8 text-center text-sm text-stone-500">PDFを読み込んでいます…</p>,
});

type Room = Database["public"]["Tables"]["rooms"]["Row"];
type Sheet = Database["public"]["Tables"]["sheet_musics"]["Row"];
type AudioFile = Database["public"]["Tables"]["audio_files"]["Row"];

const SHEET_BUCKET = "sheets";
const AUDIO_BUCKET = "audios";
const MAX_SHEET_SIZE = 50 * 1024 * 1024;
const MAX_AUDIO_SIZE = 100 * 1024 * 1024;
const MIME_TYPES: Record<string, string> = {
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
};

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "処理に失敗しました。再度お試しください。";
}

function isSheetFile(file: File): boolean {
  const extension = file.name.split(".").pop()?.toLowerCase();
  return (
    file.type === "application/pdf" ||
    ["image/png", "image/jpeg", "image/webp", "image/gif"].includes(file.type) ||
    ["pdf", "png", "jpg", "jpeg", "webp", "gif"].includes(extension ?? "")
  );
}

function isAudioFile(file: File): boolean {
  const extension = file.name.split(".").pop()?.toLowerCase();
  return (
    ["audio/mpeg", "audio/wav", "audio/x-wav", "audio/wave", "audio/vnd.wave"].includes(
      file.type,
    ) || ["mp3", "wav"].includes(extension ?? "")
  );
}

export default function RoomPage() {
  const params = useParams<{ roomId: string }>();
  const roomId = params.roomId;
  const [room, setRoom] = useState<Room | null>(null);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [audio, setAudio] = useState<AudioFile | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState<"sheet" | "audio" | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadRoom = useCallback(async () => {
    try {
      const supabase = getSupabaseClient();
      const [roomResult, sheetResult, audioResult] = await Promise.all([
        supabase.from("rooms").select("*").eq("id", roomId).maybeSingle(),
        supabase.from("sheet_musics").select("*").eq("room_id", roomId).maybeSingle(),
        supabase.from("audio_files").select("*").eq("room_id", roomId).maybeSingle(),
      ]);

      if (roomResult.error) throw roomResult.error;
      if (sheetResult.error) throw sheetResult.error;
      if (audioResult.error) throw audioResult.error;
      if (!roomResult.data) {
        setRoom(null);
        return;
      }

      setRoom(roomResult.data);
      setSheet(sheetResult.data);
      setAudio(audioResult.data);
    } catch (cause) {
      setError(getErrorMessage(cause));
    } finally {
      setLoading(false);
    }
  }, [roomId]);

  useEffect(() => {
    void Promise.resolve().then(loadRoom);
  }, [loadRoom]);

  async function uploadFile(kind: "sheet" | "audio", file: File) {
    setUploading(kind);
    setError("");
    setNotice("");

    try {
      const isSheet = kind === "sheet";
      if (isSheet && !isSheetFile(file)) {
        throw new Error("楽譜はPDFまたはPNG・JPEG・WebP・GIF画像を選択してください。");
      }
      if (!isSheet && !isAudioFile(file)) {
        throw new Error("音源はMP3またはWAVファイルを選択してください。");
      }
      if (isSheet && file.size > MAX_SHEET_SIZE) {
        throw new Error("楽譜ファイルは50MB以下にしてください。");
      }
      if (!isSheet && file.size > MAX_AUDIO_SIZE) {
        throw new Error("音源ファイルは100MB以下にしてください。");
      }

      const supabase = getSupabaseClient();
      const bucket = isSheet ? SHEET_BUCKET : AUDIO_BUCKET;
      const extension =
        file.name.match(/\.[^.]+$/)?.[0].toLowerCase() ??
        Object.entries(MIME_TYPES).find(([, mimeType]) => mimeType === file.type)?.[0];
      const path = `${roomId}/${crypto.randomUUID()}${extension ?? ""}`;
      const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(path, file, {
          upsert: true,
          contentType: (extension && MIME_TYPES[extension]) || file.type,
        });

      if (uploadError) throw uploadError;

      const title = file.name;
      const previousPath = isSheet ? sheet?.file_path : audio?.file_path;
      const { error: metadataError } = isSheet
        ? await supabase
            .from("sheet_musics")
            .upsert({ room_id: roomId, file_path: path, title }, { onConflict: "room_id" })
        : await supabase
            .from("audio_files")
            .upsert({ room_id: roomId, file_path: path, title }, { onConflict: "room_id" });

      if (metadataError) {
        const { error: cleanupError } = await supabase.storage.from(bucket).remove([path]);
        if (cleanupError) {
          throw new Error(
            `${metadataError.message} アップロードしたファイルの後片付けにも失敗しました: ${cleanupError.message}`,
          );
        }
        throw metadataError;
      }

      let cleanupWarning = "";
      if (previousPath) {
        const { error: cleanupError } = await supabase.storage.from(bucket).remove([previousPath]);
        if (cleanupError) {
          cleanupWarning = `ファイルは保存されましたが、以前のファイルを削除できませんでした: ${cleanupError.message}`;
        }
      }

      await loadRoom();
      if (cleanupWarning) setError(cleanupWarning);
      setNotice(isSheet ? "楽譜を保存しました。" : "音源を保存しました。");
    } catch (cause) {
      setError(getErrorMessage(cause));
    } finally {
      setUploading(null);
    }
  }

  function publicUrl(bucket: string, path: string): string {
    return getSupabaseClient().storage.from(bucket).getPublicUrl(path).data.publicUrl;
  }

  if (loading) {
    return (
      <main className="mx-auto flex min-h-screen max-w-6xl items-center px-6">
        <p className="text-stone-500">ルームを読み込んでいます…</p>
      </main>
    );
  }

  if (!room) {
    return (
      <main className="mx-auto flex min-h-screen max-w-6xl flex-col items-start justify-center px-6">
        <p className="text-sm font-semibold uppercase tracking-widest text-lime-700">Solfard</p>
        <h1 className="mt-4 text-3xl font-semibold">ルームが見つかりません</h1>
        {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
        <Link href="/" className="mt-6 font-semibold underline underline-offset-4">トップに戻る</Link>
      </main>
    );
  }

  const sheetUrl = sheet ? publicUrl(SHEET_BUCKET, sheet.file_path) : null;
  const audioUrl = audio ? publicUrl(AUDIO_BUCKET, audio.file_path) : null;
  const isPdf = sheet?.file_path.toLowerCase().endsWith(".pdf");

  return (
    <main className="min-h-screen">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <Link href="/" className="text-xl font-bold tracking-tight">
          solfard<span className="text-lime-600">.</span>
        </Link>
        <p className="max-w-[55%] truncate rounded-full bg-white px-4 py-2 text-xs text-stone-600 sm:text-sm">
          ROOM <span className="font-mono">{room.room_code}</span>
        </p>
      </header>

      <section className="mx-auto max-w-7xl px-5 pb-12 sm:px-8">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-stone-500">共有ルーム</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight">練習セッション</h1>
          </div>
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(window.location.href);
                setNotice("ルームURLをコピーしました。");
              } catch (cause) {
                setError(getErrorMessage(cause));
              }
            }}
            className="rounded-full border border-stone-300 bg-white px-4 py-2 text-sm font-medium hover:border-stone-500"
          >
            ルームURLをコピー
          </button>
        </div>

        {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
        {notice && <p role="status" className="mb-4 rounded-lg bg-lime-50 px-4 py-3 text-sm text-lime-900">{notice}</p>}

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.8fr)]">
          <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 px-5 py-4">
              <div>
                <h2 className="font-semibold">楽譜</h2>
                <p className="mt-1 max-w-md truncate text-sm text-stone-500">
                  {sheet?.title ?? "まだ楽譜がありません"}
                </p>
              </div>
              <label className="cursor-pointer rounded-full bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-lime-800">
                {uploading === "sheet" ? "アップロード中…" : sheet ? "楽譜を変更" : "楽譜を追加"}
                <input
                  type="file"
                  accept="application/pdf,image/png,image/jpeg,image/webp,image/gif"
                  className="sr-only"
                  disabled={uploading !== null}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void uploadFile("sheet", file);
                    event.target.value = "";
                  }}
                />
              </label>
            </div>
            <div className="flex min-h-[420px] items-center justify-center bg-stone-100 p-3 sm:min-h-[620px]">
              {sheetUrl && sheet ? (
                isPdf ? (
                  <PdfPreview key={sheet.file_path} file={sheetUrl} title={sheet.title} />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={sheetUrl}
                    alt={`${sheet.title} — 楽譜`}
                    className="max-h-[760px] max-w-full rounded-lg object-contain"
                  />
                )
              ) : (
                <div className="text-center text-sm text-stone-500">
                  <p className="text-4xl">♫</p>
                  <p className="mt-3">PDFまたは画像をアップロードすると、ここに表示されます。</p>
                </div>
              )}
            </div>
          </section>

          <aside className="flex flex-col gap-5">
            <section className="rounded-2xl border border-stone-200 bg-white p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold">音源</h2>
                  <p className="mt-1 max-w-56 truncate text-sm text-stone-500">
                    {audio?.title ?? "まだ音源がありません"}
                  </p>
                </div>
                <label className="shrink-0 cursor-pointer rounded-full bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-lime-800">
                  {uploading === "audio" ? "アップロード中…" : audio ? "音源を変更" : "音源を追加"}
                  <input
                    type="file"
                    accept="audio/mpeg,audio/wav,audio/x-wav,audio/wave,audio/vnd.wave,.mp3,.wav"
                    className="sr-only"
                    disabled={uploading !== null}
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) void uploadFile("audio", file);
                      event.target.value = "";
                    }}
                  />
                </label>
              </div>
              {audioUrl ? (
                <audio controls preload="metadata" src={audioUrl} className="mt-6 w-full">
                  お使いのブラウザーは音声再生に対応していません。
                </audio>
              ) : (
                <p className="mt-6 rounded-xl bg-stone-100 px-4 py-5 text-center text-sm text-stone-500">
                  MP3またはWAVを追加して再生できます。
                </p>
              )}
            </section>

            <section className="rounded-2xl bg-lime-100 p-5">
              <p className="text-sm font-semibold text-lime-950">このルームを共有</p>
              <p className="mt-2 text-sm leading-6 text-lime-950/75">
                URLを知っている人は、楽譜と音源を閲覧・更新できます。信頼できるメンバーとのみ共有してください。
              </p>
            </section>
          </aside>
        </div>
      </section>
    </main>
  );
}
