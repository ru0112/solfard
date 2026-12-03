export type SectionPositionError =
  | "invalid-time"
  | "invalid-page"
  | "metadata-unavailable"
  | "time-out-of-range"
  | "page-out-of-range";

export function parseStartTime(value: string): number | null {
  const normalized = value.trim();
  const secondsOnly = normalized.match(/^\d+(?:\.\d+)?$/);

  if (secondsOnly) {
    const seconds = Number(normalized);
    return Number.isFinite(seconds) ? seconds : null;
  }

  const minutesAndSeconds = normalized.match(/^(\d+):([0-5]?\d(?:\.\d+)?)$/);
  if (!minutesAndSeconds) return null;

  const minutes = Number(minutesAndSeconds[1]);
  const seconds = Number(minutesAndSeconds[2]);
  const totalSeconds = minutes * 60 + seconds;
  return Number.isFinite(totalSeconds) ? totalSeconds : null;
}

export function validateSectionPosition(
  startSeconds: number,
  page: number,
  duration: number | null,
  pageCount: number | null,
): SectionPositionError | null {
  if (!Number.isFinite(startSeconds) || startSeconds < 0) return "invalid-time";
  if (!Number.isInteger(page) || page < 1) return "invalid-page";
  if (
    duration === null ||
    !Number.isFinite(duration) ||
    duration < 0 ||
    pageCount === null ||
    !Number.isInteger(pageCount) ||
    pageCount < 1
  ) {
    return "metadata-unavailable";
  }
  if (startSeconds > duration) return "time-out-of-range";
  if (page > pageCount) return "page-out-of-range";
  return null;
}

export function getSectionPositionErrorMessage(error: SectionPositionError): string {
  switch (error) {
    case "invalid-time":
      return "開始時間は0以上の有効な秒数で入力してください。";
    case "invalid-page":
      return "ページ番号は1以上の整数で入力してください。";
    case "metadata-unavailable":
      return "音源の再生時間と楽譜のページ数を読み込んでからお試しください。";
    case "time-out-of-range":
      return "開始時間が音源の総再生時間を超えています。";
    case "page-out-of-range":
      return "ページ番号が楽譜の総ページ数を超えています。";
  }
}

export function formatPlaybackTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const wholeSeconds = Math.floor(seconds);
  const minutes = Math.floor(wholeSeconds / 60);
  const remainingSeconds = String(wholeSeconds % 60).padStart(2, "0");
  return `${minutes}:${remainingSeconds}`;
}
