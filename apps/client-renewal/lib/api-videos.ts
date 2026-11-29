import { api } from "@/lib/api";
import { getYoutubeIdFromUrl } from "@/lib/youtube-id";
import type { IYoutube, YoutubeType } from "type";

/** GET /api/videos 페이지 항목 (인터셉터 적용 후 본문은 { content, totalElements }) */
export type VideoListItemDto = {
  id: string;
  url: string;
  title: string;
  date: string;
  mainText: string;
  preacher: string;
  type: string;
  createdAt: number;
};

export type GetVideosPageParams = {
  /** 생략 시 서버가 타입 전체 목록 반환 */
  type?: YoutubeType;
  /** 서버 기준 0부터 */
  page: number;
  size: number;
};

function unwrapPayload(raw: unknown): unknown {
  if (raw && typeof raw === "object" && !Array.isArray(raw) && "data" in raw) {
    const inner = (raw as Record<string, unknown>).data;
    if (inner !== undefined) return inner;
  }
  return raw;
}

function parseVideoListPayload(payload: unknown): {
  items: VideoListItemDto[];
  totalElements: number;
} {
  const data = unwrapPayload(payload);

  if (Array.isArray(data)) {
    return { items: data as VideoListItemDto[], totalElements: data.length };
  }

  if (data && typeof data === "object") {
    const o = data as Record<string, unknown>;
    const content = o.content;
    if (Array.isArray(content)) {
      const te = o.totalElements;
      const totalElements =
        typeof te === "number"
          ? te
          : typeof te === "string"
            ? Number(te) || content.length
            : content.length;
      return { items: content as VideoListItemDto[], totalElements };
    }
  }

  return { items: [], totalElements: 0 };
}

function mapToIYoutube(v: VideoListItemDto): IYoutube {
  return {
    id: v.id,
    url: v.url,
    title: v.title,
    date: v.date,
    mainText: v.mainText,
    preacher: v.preacher,
    type: v.type as YoutubeType,
    createdAt: v.createdAt,
  };
}

/** 페이지 단위 조회 (`type` 없으면 전체, 있으면 해당 타입만 — page는 0부터) */
export async function getVideosPage(params: GetVideosPageParams): Promise<{
  videos: IYoutube[];
  totalElements: number;
}> {
  const { type, page, size } = params;
  const query = type !== undefined ? { type, page, size } : { page, size };
  const { data } = await api.get<unknown>("/videos", { params: query });
  const { items, totalElements } = parseVideoListPayload(data);
  return {
    videos: items.map(mapToIYoutube),
    totalElements,
  };
}

/** 설교 목록 페이지 크기 */
export const SERMONS_PAGE_SIZE = 10;

/** 비공개 필터링을 위해 한 번에 가져올 최대 개수 (전체 영상 수보다 넉넉히) */
const ALL_VIDEOS_SIZE = 1000;

/**
 * 비공개·삭제된 유튜브 영상을 목록에서 뺀다(`/youtube-status` 서버 확인).
 * 확인에 실패하면 원래 목록을 그대로 돌려준다.
 */
export async function filterPlayableVideos(videos: IYoutube[]): Promise<IYoutube[]> {
  const ids = videos.map((v) => getYoutubeIdFromUrl(v.url)).filter((id): id is string => !!id);
  if (ids.length === 0) return videos;
  try {
    const res = await fetch("/youtube-status", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids }),
    });
    if (!res.ok) return videos;
    const { unavailable } = (await res.json()) as { unavailable?: string[] };
    const blocked = new Set(unavailable ?? []);
    return videos.filter((v) => {
      const id = getYoutubeIdFromUrl(v.url);
      return !id || !blocked.has(id);
    });
  } catch {
    return videos;
  }
}

/**
 * 설교·찬양 보드용: 해당 타입 전체를 받아 재생 불가 영상을 뺀 목록.
 * 페이지 나눔은 화면에서 처리한다(서버 페이지 단위로 거르면 페이지마다 개수가 들쭉날쭉해지므로).
 */
export async function getPlayableVideos(type?: YoutubeType): Promise<IYoutube[]> {
  const { videos } = await getVideosPage({ type, page: 0, size: ALL_VIDEOS_SIZE });
  return filterPlayableVideos(videos);
}
