"use client";

import { useQuery } from "@tanstack/react-query";
import { formatVideoDate } from "@/lib/format-video-date";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import { YoutubeThumbnailPlayer } from "@/components/youtube/youtube-thumbnail-player";
import { getYoutube } from "@/lib/api-youtube";
import { getYoutubeIdFromUrl } from "@/lib/youtube-id";
import type { IYoutube } from "type";

/** 가로 스크롤 목록: 스크롤바 숨김 + 카드 단위 스냅 */
const H_SCROLL =
  "snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

function BigVideo({ video, className }: { video: IYoutube; className?: string }) {
  const id = getYoutubeIdFromUrl(video.url) ?? video.url;
  return (
    <article className={`w-full ${className ?? ""}`}>
      <div className="bg-[#F4F6F9]">
        <YoutubeThumbnailPlayer videoId={id} title={video.title} className="aspect-video w-full" />
      </div>
      <div className="pt-4 lg:pt-5">
        <p className="mb-1.5 text-[13px] font-semibold text-[#2453C9] sm:text-sm">주일예배</p>
        <p className="mb-1.5 line-clamp-1 text-lg font-bold tracking-[-0.02em] text-[#191F28] sm:text-xl">
          {video.title}
        </p>
        <p className="text-[13px] text-[#8B95A1] sm:text-sm lg:text-[15px]">
          {video.preacher} · 주후 {formatVideoDate(video.date)}
        </p>
      </div>
    </article>
  );
}

function SmallVideo({ video, className }: { video: IYoutube; className?: string }) {
  const id = getYoutubeIdFromUrl(video.url) ?? video.url;
  return (
    <article
      className={`w-[157px] shrink-0 snap-start sm:w-[180px] lg:w-[250px] ${className ?? ""}`}
    >
      <div className="bg-[#F4F6F9]">
        <YoutubeThumbnailPlayer
          videoId={id}
          title={video.title}
          size="compact"
          className="aspect-video w-full"
        />
      </div>
      <div className="pt-2.5 sm:pt-3">
        <p className="mb-1 text-[12px] font-semibold text-[#2453C9] sm:text-[13px]">주일예배</p>
        <p className="mb-0.5 line-clamp-1 text-[15px] font-semibold tracking-[-0.01em] text-[#191F28] sm:text-base">
          {video.title}
        </p>
        <p className="text-[12px] text-[#8B95A1] sm:text-[13px]">
          주후 {formatVideoDate(video.date)}
        </p>
      </div>
    </article>
  );
}

/**
 * 지난 설교 가로 스크롤.
 * - md 이상: 좌우 화살표 버튼(마우스 사용자도 넘길 수 있게)
 * - 모바일: 손가락 스와이프 (전체 목록은 섹션 상단 "자세히 보기")
 */
function SmallVideoRail({
  videos,
  mobileOnlyCount = 0,
}: {
  videos: IYoutube[];
  /** 앞에서부터 이 개수만큼은 모바일에서만 노출(md 이상은 큰 영상으로 이미 보임) */
  mobileOnlyCount?: number;
}) {
  const railRef = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const updateEdges = useCallback(() => {
    const el = railRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    const el = railRef.current;
    if (!el) return;
    updateEdges();
    el.addEventListener("scroll", updateEdges, { passive: true });
    window.addEventListener("resize", updateEdges);
    return () => {
      el.removeEventListener("scroll", updateEdges);
      window.removeEventListener("resize", updateEdges);
    };
  }, [updateEdges, videos.length]);

  /** 보이는 폭의 약 90%만큼 이동 → 다음 카드 묶음이 이어서 보이도록 */
  const scrollByPage = (dir: 1 | -1) => {
    const el = railRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: "smooth" });
  };

  const arrowClass =
    "flex size-10 items-center justify-center border border-[#E6E6E6] bg-white text-[#1e2a4a] transition-colors hover:bg-[#F4F6F9] disabled:cursor-default disabled:text-[#C9CED6] disabled:hover:bg-white";

  return (
    <div>
      <div className="mb-4 hidden items-center justify-between md:flex lg:mb-5">
        <p className="text-[15px] font-semibold text-[#4E5968] lg:text-base">지난 설교</p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => scrollByPage(-1)}
            disabled={!canPrev}
            aria-label="이전 설교 보기"
            className={arrowClass}
          >
            <ChevronLeft className="size-5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => scrollByPage(1)}
            disabled={!canNext}
            aria-label="다음 설교 보기"
            className={arrowClass}
          >
            <ChevronRight className="size-5" aria-hidden />
          </button>
        </div>
      </div>

      <div className="relative">
        <div
          ref={railRef}
          className={`flex gap-4 pb-1 pr-[22px] sm:gap-5 sm:pr-[35px] md:pr-0 lg:gap-6 ${H_SCROLL}`}
        >
          {videos.map((video, i) => (
            <SmallVideo
              video={video}
              key={video.id}
              className={i < mobileOnlyCount ? "md:hidden" : undefined}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export function VideosSection() {
  const { data, isPending, isError } = useQuery({
    queryKey: ["youtube", "main"],
    queryFn: () => getYoutube("main"),
  });

  if (isPending) {
    return (
      <div className="flex min-h-[200px] w-full items-center justify-center pb-[60px] pt-[55px]">
        <Loader2 className="h-10 w-10 animate-spin text-[#1e2a4a]" />
      </div>
    );
  }

  if (isError || !data?.videos?.length) {
    return null;
  }

  // API는 설교 날짜(date) 최신순 → 앞의 2개를 크게, 나머지를 작은 목록으로(중복 없음)
  const { videos } = data;
  const bigVideos = videos.slice(0, 2);
  const smallVideos = videos.slice(2);

  return (
    <div className="pb-[60px] pl-[22px] pt-[55px] sm:pb-[48px] sm:pl-[35px] md:px-[30px] md:pb-[60px] md:pt-[80px] lg:px-[125px] lg:pb-[70px]">
      {/* 섹션 제목: "처음 오셨나요?"와 같은 영문 소제목 + 제목 구성 */}
      <div className="mb-6 flex items-end justify-between gap-4 pr-[22px] sm:mb-8 sm:pr-[35px] md:mb-10 md:pr-0 lg:mb-12">
        <div>
          <p className="text-[13px] font-semibold tracking-[0.2em] text-[#2453C9]">
            WORD &amp; WORSHIP
          </p>
          <h2 className="mt-3 text-3xl font-bold text-[#1e2a4a] sm:text-4xl">말씀과 찬양</h2>
        </div>
        <Link
          href="/sermons"
          className="flex shrink-0 items-center gap-1 pb-1 text-[14px] font-semibold text-[#4E5968] transition-colors hover:text-[#1e2a4a] sm:text-[15px]"
        >
          전체 보기
          <ChevronRight className="size-4" aria-hidden />
        </Link>
      </div>
      {/* 모바일: 최신 1개만 크게 / md 이상: 2개 나란히 */}
      <div className="mb-8 grid pr-[22px] sm:mb-11 sm:pr-[35px] md:mb-10 md:grid-cols-2 md:gap-5 md:pr-0 lg:mb-14 lg:gap-8">
        {bigVideos.map((video, i) => (
          <BigVideo
            video={video}
            key={video.id}
            className={i > 0 ? "hidden md:block" : undefined}
          />
        ))}
      </div>
      {/* 두 번째 영상은 모바일에서 작은 목록 맨 앞으로 */}
      <SmallVideoRail
        videos={[...bigVideos.slice(1), ...smallVideos]}
        mobileOnlyCount={bigVideos.length - 1}
      />
    </div>
  );
}
