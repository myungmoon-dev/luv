import { isYoutubeVideoPlayable, YOUTUBE_ID_PATTERN } from "@/lib/youtube-playable";

/** `/api/*`는 백엔드로 프록시되므로 별도 경로 사용 */
const MAX_IDS = 1000;
const CONCURRENCY = 16;

/**
 * POST /youtube-status  { ids: string[] }  →  { unavailable: string[] }
 * 비공개·삭제 등으로 재생할 수 없는 유튜브 영상 ID만 돌려준다.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ message: "invalid json" }, { status: 400 });
  }

  const rawIds = (body as { ids?: unknown } | null)?.ids;
  const ids = Array.isArray(rawIds)
    ? [
        ...new Set(
          rawIds.filter((v): v is string => typeof v === "string" && YOUTUBE_ID_PATTERN.test(v)),
        ),
      ].slice(0, MAX_IDS)
    : [];

  const unavailable: string[] = [];
  let cursor = 0;
  // 동시에 최대 CONCURRENCY개씩만 유튜브에 요청
  await Promise.all(
    Array.from({ length: Math.min(CONCURRENCY, ids.length) }, async () => {
      while (cursor < ids.length) {
        const id = ids[cursor++];
        if (!(await isYoutubeVideoPlayable(id))) unavailable.push(id);
      }
    }),
  );

  return Response.json({ unavailable });
}
