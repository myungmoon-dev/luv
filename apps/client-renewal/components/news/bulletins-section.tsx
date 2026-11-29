"use client";

import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import { ChevronRight, ChevronsUpDown, Loader2, X, ZoomIn } from "lucide-react";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { NewsPagination } from "@/components/news/news-pagination";
import { NewsNavStrip } from "@/components/news/news-section-nav";
import { Sheet, SheetClose, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { getBulletin, getBulletins } from "@/lib/api-bulletins";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 10;
/** 전체 주보 수보다 넉넉히 */
const ALL_SIZE = 1000;
const MONTHS = Array.from({ length: 12 }, (_, i) => String(i + 1));

const WEEK_ORDINALS = ["첫째", "둘째", "셋째", "넷째", "다섯째"];

/** 날짜 최신순 목록을 "2026년 11월" 단위로 묶음(순서 유지) */
function groupByMonth<T extends { date: string }>(items: T[]) {
  const groups: { key: string; label: string; items: T[] }[] = [];
  for (const item of items) {
    const d = dayjs(item.date);
    const key = d.format("YYYY-MM");
    const last = groups[groups.length - 1];
    if (last?.key === key) last.items.push(item);
    else groups.push({ key, label: d.format("YYYY년 M월"), items: [item] });
  }
  return groups;
}

/** 2026-11-15 → "2026년 11월 15일" */
function formatBulletinDate(date: string) {
  return dayjs(date).format("YYYY년 M월 D일");
}

type SelectOption = { value: string; label: string; disabled?: boolean };

/** 네이티브 select(모바일에서 OS 선택창 사용) + 위아래 화살표 아이콘 */
function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
}) {
  return (
    <label className="relative block w-[150px] sm:w-[180px]">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "h-12 w-full cursor-pointer appearance-none border bg-white pl-4 pr-10 text-[16px] font-medium text-[#1e2a4a] outline-none transition-colors",
          "border-[#D1D6DB] hover:border-[#1e2a4a] focus-visible:border-[#1e2a4a] focus-visible:ring-1 focus-visible:ring-[#1e2a4a]",
        )}
      >
        {options.map((o) => (
          <option key={o.value || "all"} value={o.value} disabled={o.disabled}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronsUpDown
        className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-[#8B95A1]"
        aria-hidden
      />
    </label>
  );
}

export function BulletinsSection() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const yearParam = searchParams.get("year") ?? "";
  const monthParam = searchParams.get("month") ?? "";

  const [open, setOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // 연·월 필터를 위해 전체(150건 내외)를 한 번 받아 화면에서 거르고 페이지를 나눈다
  const { data: allData, isPending } = useQuery({
    queryKey: ["bulletins", "all"],
    queryFn: () => getBulletins({ page: 1, size: ALL_SIZE }),
  });
  const all = useMemo(
    () => [...(allData?.bulletins ?? [])].sort((a, b) => (a.date < b.date ? 1 : -1)),
    [allData],
  );
  const newestId = all[0]?._id ?? null;
  /** 가장 최근 주보가 있는 달(YYYY-MM) — 이 달 제목만 파란색 */
  const newestMonthKey = all[0] ? dayjs(all[0].date).format("YYYY-MM") : null;

  /** 데이터가 있는 연도(최신순) */
  const years = useMemo(() => [...new Set(all.map((b) => dayjs(b.date).format("YYYY")))], [all]);
  /** 선택한 연도에서 데이터가 있는 월 */
  const monthsWithData = useMemo(
    () =>
      new Set(
        all
          .filter((b) => !yearParam || dayjs(b.date).format("YYYY") === yearParam)
          .map((b) => String(dayjs(b.date).month() + 1)),
      ),
    [all, yearParam],
  );
  const filtered = useMemo(
    () =>
      all.filter((b) => {
        const d = dayjs(b.date);
        if (yearParam && d.format("YYYY") !== yearParam) return false;
        if (monthParam && String(d.month() + 1) !== monthParam) return false;
        return true;
      }),
    [all, yearParam, monthParam],
  );
  const pageItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  /** 필터 변경 → 1페이지로 */
  const setFilter = (key: "year" | "month", value: string) => {
    const p = new URLSearchParams(searchParams.toString());
    if (value) p.set(key, value);
    else p.delete(key);
    if (key === "year") p.delete("month");
    p.delete("page");
    p.delete("latest");
    const qs = p.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  /**
   * `?latest=1`(메인 "이번 주 주보" 버튼)로 들어오면 첫 페이지 맨 위(최신) 주보를 바로 연다.
   * 상태로 복사하지 않고 주소에서 파생 → 창을 닫을 때 주소의 latest만 지우면 자동으로 닫힘
   * (새로고침·뒤로 가기 시 다시 열리지 않음)
   */
  const isLatestRequest = searchParams.get("latest") === "1";
  const latestId = isLatestRequest ? newestId : null;
  const activeId = selectedId ?? latestId;
  const sheetOpen = open || !!latestId;

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) {
      setSelectedId(null);
    }
    if (!next && isLatestRequest) {
      const p = new URLSearchParams(searchParams.toString());
      p.delete("latest");
      const qs = p.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    }
  };

  const { data: detail, isPending: detailPending } = useQuery({
    queryKey: ["bulletin", activeId],
    queryFn: () => getBulletin(activeId!),
    enabled: !!activeId && sheetOpen,
  });

  const setPage = (n: number) => {
    const p = new URLSearchParams(searchParams.toString());
    p.set("page", String(n));
    router.push(`${pathname}?${p.toString()}`);
  };

  useEffect(() => {
    if (!allData) return;
    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    if (page > totalPages) {
      const p = new URLSearchParams(searchParams.toString());
      p.set("page", String(totalPages));
      router.replace(`${pathname}?${p.toString()}`);
    }
  }, [allData, filtered.length, page, pathname, router, searchParams]);

  const openBulletin = (id: string) => {
    setSelectedId(id);
    setOpen(true);
  };

  return (
    <>
      <NewsNavStrip />
      <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:px-8">
        <header className="mb-8">
          <h1 className="text-2xl font-bold text-[#1e2a4a] sm:text-3xl">주보</h1>
          <p className="mt-2 text-sm text-[#496674]">날짜별 주보 이미지를 확인할 수 있습니다.</p>
        </header>

        {isPending ? (
          <div className="flex min-h-[200px] items-center justify-center">
            <Loader2 className="size-10 animate-spin text-[#1e2a4a]" aria-hidden />
          </div>
        ) : (
          <>
            {/* 연·월 필터 (드롭다운) */}
            <div className="mb-6 flex gap-2">
              <FilterSelect
                label="연도"
                value={yearParam}
                onChange={(v) => setFilter("year", v)}
                options={[
                  { value: "", label: "전체 연도" },
                  ...years.map((y) => ({ value: y, label: `${y}년` })),
                ]}
              />
              <FilterSelect
                label="월"
                value={monthParam}
                onChange={(v) => setFilter("month", v)}
                options={[
                  { value: "", label: "전체 월" },
                  ...MONTHS.map((m) => ({
                    value: m,
                    label: `${m}월`,
                    disabled: !monthsWithData.has(m),
                  })),
                ]}
              />
            </div>

            {filtered.length === 0 && (
              <p className="border-t-2 border-[#1e2a4a] py-16 text-center text-[15px] text-[#8B95A1]">
                해당 기간의 주보가 없습니다.
              </p>
            )}

            {/* 월별 묶음 + 일(日) 강조. 관리자 제목(오타 포함) 대신 날짜(DB date)로 "N월 O째 주" 생성 */}
            <div className={cn("border-t-2 border-[#1e2a4a]", filtered.length === 0 && "hidden")}>
              {groupByMonth(pageItems).map(({ key, label, items }) => (
                <section
                  key={key}
                  aria-label={label}
                  className="first:[&>h2]:pt-5 sm:first:[&>h2]:pt-6"
                >
                  {/* 연월 제목: 회색 띠 대신 네이비 굵은 글씨 + 아래 네이비 선으로 묶음 시작을 분명하게 */}
                  <h2 className="flex items-baseline gap-2 border-b border-[#1e2a4a]/20 px-3 pb-3 pt-8 sm:px-4 sm:pt-10">
                    <span
                      className={cn(
                        "text-[20px] font-bold tracking-[-0.01em] sm:text-[22px]",
                        key === newestMonthKey ? "text-[#2453C9]" : "text-[#1e2a4a]",
                      )}
                    >
                      {label}
                    </span>
                  </h2>
                  <ul className="bg-white">
                    {items.map((b) => {
                      const d = dayjs(b.date);
                      return (
                        <li key={b._id} className="border-b border-[#E5E8EB]">
                          <button
                            type="button"
                            onClick={() => openBulletin(b._id)}
                            aria-label={`${formatBulletinDate(b.date)} 주보 보기`}
                            className="group flex w-full items-center gap-4 px-3 py-3.5 text-left outline-none transition-colors hover:bg-[#F7F8FA] focus-visible:bg-[#F7F8FA] sm:gap-6 sm:px-4 sm:py-4"
                          >
                            <span className="w-[68px] shrink-0 text-[20px] font-semibold tabular-nums leading-none text-[#1e2a4a] sm:w-[76px] sm:text-[22px]">
                              {d.format("M/DD")}
                            </span>
                            <span className="flex-1 text-[15px] font-medium text-[#4E5968] sm:text-[16px]">
                              {WEEK_ORDINALS[Math.ceil(d.date() / 7) - 1]} 주
                            </span>
                            <ChevronRight
                              className="size-5 shrink-0 text-[#B0B8C1] transition-transform group-hover:translate-x-0.5 group-hover:text-[#1e2a4a]"
                              aria-hidden
                            />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>

            <NewsPagination
              currentPage={page}
              totalItems={filtered.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      <Sheet open={sheetOpen} onOpenChange={handleOpenChange}>
        <SheetContent
          side="right"
          hideClose
          className="w-full gap-0 overflow-y-auto border-l-0 bg-[#F4F6F9] p-0 sm:max-w-2xl lg:max-w-4xl"
        >
          {/* 상단 고정 바: 날짜 · 장 수 · 닫기 */}
          <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-[#E5E8EB] bg-white py-3 pl-5 pr-2 sm:pl-8">
            <div className="min-w-0">
              <p className="text-[12px] font-semibold tracking-[0.1em] text-[#2453C9]">주보</p>
              <SheetTitle className="mt-0.5 text-[18px] font-bold text-[#1e2a4a] sm:text-[20px]">
                {detail ? formatBulletinDate(detail.date) : "주보"}
              </SheetTitle>
            </div>
            <SheetClose className="flex size-11 shrink-0 items-center justify-center text-[#1e2a4a] outline-none transition-colors hover:bg-[#F4F6F9] focus-visible:ring-2 focus-visible:ring-[#2453C9]">
              <X className="size-6" aria-hidden />
              <span className="sr-only">닫기</span>
            </SheetClose>
          </div>

          {detailPending || !detail ? (
            <div className="flex min-h-[240px] items-center justify-center p-8">
              <Loader2 className="size-10 animate-spin text-[#1e2a4a]" aria-hidden />
            </div>
          ) : detail.imageUrls?.length ? (
            /* 모든 장을 세로로 이어 붙임: 창 폭에 맞춰 원래 비율 그대로, 보일 때 로드 */
            <ol className="flex flex-col gap-4 px-3 py-4 sm:gap-6 sm:px-8 sm:py-8">
              {detail.imageUrls.map((url, i) => (
                <li key={url}>
                  {i === 0 && (
                    <p className="mb-3 flex items-center justify-center gap-1.5 bg-[#EAF0FD] py-2.5 text-[14px] font-semibold text-[#2453C9] sm:text-[15px]">
                      <ZoomIn className="size-4" aria-hidden />
                      이미지를 누르면 크게 볼 수 있어요
                    </p>
                  )}
                  {/* 이미지를 누르면 원본을 새 창으로(모바일 확대용) */}
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${i + 1}쪽 원본 크게 보기 (새 창)`}
                    className="block cursor-zoom-in outline-none focus-visible:ring-2 focus-visible:ring-[#2453C9]"
                  >
                    <Image
                      src={url}
                      alt={`${formatBulletinDate(detail.date)} 주보 ${i + 1}쪽`}
                      width={1240}
                      height={1754}
                      className="h-auto w-full bg-white"
                      unoptimized
                      priority={i === 0}
                      sizes="(max-width: 1024px) 100vw, 896px"
                    />
                  </a>
                  <div className="mt-2 text-center text-[13px] text-[#6B7684]">
                    <span>
                      {i + 1} / {detail.imageUrls.length}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="p-8 text-sm text-[#496674]">등록된 이미지가 없습니다.</p>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}
