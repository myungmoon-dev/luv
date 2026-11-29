/**
 * (서버 전용) 유튜브 영상이 외부에서 재생 가능한지 oEmbed로 확인한다.
 * - 200: 공개·일부공개 → 재생 가능
 * - 401/403: 비공개 또는 퍼가기 차단, 404: 삭제 → 재생 불가
 * - 그 밖의 오류(429·5xx·네트워크)는 판단을 보류하고 "재생 가능"으로 둔다(목록이 통째로 비는 것 방지)
 * 결과는 Next 데이터 캐시에 6시간 보관 → 같은 영상은 6시간에 한 번만 유튜브에 묻는다.
 */
const OEMBED_URL = "https://www.youtube.com/oembed?format=json&url=";
const REVALIDATE_SECONDS = 60 * 60 * 6;

export const YOUTUBE_ID_PATTERN = /^[\w-]{11}$/;

export async function isYoutubeVideoPlayable(videoId: string): Promise<boolean> {
  const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;
  try {
    const res = await fetch(`${OEMBED_URL}${encodeURIComponent(watchUrl)}`, {
      next: { revalidate: REVALIDATE_SECONDS },
    });
    if (res.ok) return true;
    return !(res.status === 401 || res.status === 403 || res.status === 404);
  } catch {
    return true;
  }
}
