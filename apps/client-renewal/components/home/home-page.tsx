"use client";

import { useCallback, useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  FileText,
  House,
  MapPin,
  Radio,
} from "lucide-react";

import { getLive } from "@/lib/api-youtube";
import { getHomeYoutube, getHomeImages } from "@/lib/api-home";
import { getYoutubeIdFromUrl } from "@/lib/youtube-id";

import { VideosSection } from "./videos-section";
import { YoutubeVideo } from "@/components/youtube/youtube-video";

/**
 * 히어로 버튼 공통 스타일.
 * ui/Button(default variant)은 링크일 때 `[a]:hover:bg-primary/80`(거의 검정)이 우선 적용돼
 * 지정한 hover 색이 무시되므로 Link에 직접 스타일을 준다.
 */
const HERO_BTN =
  "inline-flex h-12 items-center justify-center gap-1.5 whitespace-nowrap border px-3 text-[15px] font-semibold transition-colors duration-200 outline-none focus-visible:ring-2 focus-visible:ring-[#2453C9] focus-visible:ring-offset-2 sm:h-14 sm:min-w-[200px] sm:gap-2 sm:px-7 sm:text-base";

function TopHeroYoutube({ youtubeUrl }: { youtubeUrl?: string }) {
  const videoId = youtubeUrl ? getYoutubeIdFromUrl(youtubeUrl) : null;
  if (!videoId) return null;

  return (
    <div className="absolute inset-0 overflow-hidden opacity-70">
      <YoutubeVideo
        videoId={videoId}
        className="h-full w-full origin-center scale-[1.75] transform-gpu md:scale-[1.55] lg:scale-[1.35]"
        autoplay
        mute
        loop
      />
      <div className="absolute inset-0" />
    </div>
  );
}

function HomeImageCarousel({ images }: { images: { id: string; imageUrl: string }[] }) {
  const [index, setIndex] = useState(0);
  const safeIndex = images.length > 0 ? index % images.length : 0;

  const prev = useCallback(
    () => setIndex((i) => (i - 1 + images.length) % images.length),
    [images.length],
  );
  const next = useCallback(() => setIndex((i) => (i + 1) % images.length), [images.length]);

  useEffect(() => {
    if (images.length <= 1) return;
    const timer = setInterval(next, 5000);
    return () => clearInterval(timer);
  }, [images.length, next]);

  return (
    <div className="relative aspect-video w-full max-w-3xl overflow-hidden">
      {images.length === 0 ? (
        <div className="h-full w-full animate-pulse bg-gray-200" />
      ) : (
        <>
          {images.map((img, i) => (
            <div
              key={img.id}
              className="absolute inset-0 transition-opacity duration-700"
              style={{ opacity: i === safeIndex ? 1 : 0, zIndex: i === safeIndex ? 1 : 0 }}
            >
              <Image
                src={img.imageUrl}
                alt="명문교회"
                fill
                className="object-cover"
                sizes="(max-width: 768px) 100vw, 768px"
                priority={i === 0}
              />
            </div>
          ))}
          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={prev}
                className="absolute left-2 top-1/2 z-10 -translate-y-1/2 rounded-full bg-black/40 p-1.5 text-white transition hover:bg-black/60"
                aria-label="이전 이미지"
              >
                <ChevronLeft className="size-5" />
              </button>
              <button
                type="button"
                onClick={next}
                className="absolute right-2 top-1/2 z-10 -translate-y-1/2 rounded-full bg-black/40 p-1.5 text-white transition hover:bg-black/60"
                aria-label="다음 이미지"
              >
                <ChevronRight className="size-5" />
              </button>
              <div className="absolute bottom-2 left-1/2 z-10 flex -translate-x-1/2 gap-1.5">
                {images.map((img, i) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setIndex(i)}
                    className={`size-2 rounded-full transition ${
                      i === safeIndex ? "bg-white" : "bg-white/50"
                    }`}
                    aria-label={`이미지 ${i + 1}`}
                  />
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

export function HomePage() {
  const { data: live } = useQuery({
    queryKey: ["youtube", "live"],
    queryFn: getLive,
  });

  const { data: homeYoutube } = useQuery({
    queryKey: ["home", "youtube"],
    queryFn: getHomeYoutube,
  });

  const { data: homeImages = [] } = useQuery({
    queryKey: ["home", "images"],
    queryFn: getHomeImages,
  });

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <main className="flex-1">
        <section className="relative z-0 w-full overflow-hidden bg-[#1e2a4a]">
          <div className="relative aspect-video w-full md:aspect-[2.95]">
            <div className="absolute inset-0 bg-[#1e2a4a]" />
            <TopHeroYoutube youtubeUrl={homeYoutube?.youtubeUrl} />
          </div>
        </section>

        <section className="px-6 pb-24 pt-12 sm:pb-28 sm:pt-16 lg:px-16 lg:pb-36 lg:pt-20">
          <div className="mx-auto flex max-w-7xl flex-col gap-4">
            <div className="flex flex-col gap-8 lg:gap-16">
              <div className="flex flex-col gap-4">
                <h1 className="flex flex-col text-4xl font-bold leading-tight text-[#1e2a4a] sm:text-5xl lg:text-6xl">
                  <span className="text-[#333333]">LOVE BEGINS,</span>
                  <span className="leading-10">MYUNGMOON CHURCH!</span>
                </h1>
                <p className="text-lg font-bold text-[#1e2a4a] sm:text-[22px]">
                  사랑의 시작, 명문교회에 오신 것을 환영합니다!
                </p>
              </div>
              {/* 주 버튼(라이브, 채움) / 보조 버튼(가정 예배, 테두리) — 모바일은 2열 같은 너비, 360px 미만은 1열 */}
              <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:flex sm:gap-4">
                <Link
                  href={live?.url || "https://www.youtube.com/@myungmoonchurch"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`group ${HERO_BTN} border-[#1e2a4a] bg-[#1e2a4a] text-white hover:border-[#2B3D6B] hover:bg-[#2B3D6B] active:bg-[#16213D]`}
                >
                  <Radio className="size-[18px] shrink-0" aria-hidden />
                  유튜브 라이브
                  <ArrowUpRight
                    className="hidden size-4 shrink-0 opacity-70 transition-transform sm:block group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </Link>
                <Link
                  href="/discipleship/family-worship"
                  className={`${HERO_BTN} border-[#1e2a4a] bg-white text-[#1e2a4a] hover:bg-[#EEF1F7] active:bg-[#E2E7F0]`}
                >
                  <House className="size-[18px] shrink-0" aria-hidden />
                  가정 예배
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="px-6 pb-24 lg:px-16">
          <div className="mx-auto max-w-7xl">
            <div className="flex flex-col gap-10 sm:gap-12 md:flex-row md:items-center md:gap-12 lg:gap-24">
              <HomeImageCarousel images={homeImages} />

              <div className="md:max-w-md">
                {/* 밑줄 장식 대신 영문 소제목(히어로 "LOVE BEGINS"와 같은 결) */}
                <p className="text-[13px] font-semibold tracking-[0.2em] text-[#2453C9]">WELCOME</p>
                <h2 className="mt-3 text-nowrap text-3xl font-bold text-[#1e2a4a] sm:text-4xl">
                  처음 오셨나요?
                </h2>
                <p className="mt-5 text-lg leading-relaxed text-[#496674]">
                  여러분의 방문을 진심으로 환영합니다!
                  <br />
                  예배 안내와 오시는 방법 등 처음 방문 시
                  <br />
                  필요한 모든 정보를 확인해 보세요.
                </p>
                {/* 주: 예배 안내·오시는 길(본문 문구와 일치) / 보조: 최신 주보 바로 열기 */}
                <div className="mt-8 grid grid-cols-2 gap-3 sm:w-[360px]">
                  <Link
                    href="/about/services"
                    className="inline-flex h-12 items-center justify-center gap-1.5 border border-[#1e2a4a] bg-[#1e2a4a] px-4 text-[15px] font-semibold text-white outline-none transition-colors duration-200 hover:border-[#2B3D6B] hover:bg-[#2B3D6B] focus-visible:ring-2 focus-visible:ring-[#2453C9] focus-visible:ring-offset-2 active:bg-[#16213D] sm:px-6"
                  >
                    <MapPin className="size-[18px] shrink-0" aria-hidden />
                    예배 안내
                  </Link>
                  <Link
                    href="/news/bulletins?latest=1"
                    className="inline-flex h-12 items-center justify-center gap-1.5 border border-[#1e2a4a] bg-white px-4 text-[15px] font-semibold text-[#1e2a4a] outline-none transition-colors duration-200 hover:bg-[#EEF1F7] focus-visible:ring-2 focus-visible:ring-[#2453C9] focus-visible:ring-offset-2 active:bg-[#E2E7F0] sm:px-6"
                  >
                    <FileText className="size-[18px] shrink-0" aria-hidden />
                    이번 주 주보
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        <VideosSection />

        <section className="bg-[#1e2a4a] px-6 py-16 text-white sm:py-20 lg:px-16 lg:py-24">
          <div className="mx-auto max-w-4xl text-center">
            <h2 className="text-3xl font-bold sm:text-4xl">Next Generation</h2>
            <div className="mx-auto my-6 h-[2px] w-16 bg-white" />
            <p
              className="mx-auto max-w-2xl text-lg leading-relaxed text-white/80"
              suppressHydrationWarning
            >
              {"영아부부터 청년부까지, 다음 세대를 위한"}
              <br />
              {"다양한 프로그램과 예배가 준비되어 있습니다."}
            </p>
            <div className="mt-10">
              <Link
                href="/education"
                className="inline-flex h-12 items-center justify-center bg-white px-8 text-sm font-medium tracking-wider text-[#1e2a4a] outline-none transition-colors duration-200 hover:bg-[#E3E8F2] focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#1e2a4a] active:bg-[#D5DCEA]"
              >
                더 알아보기
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
