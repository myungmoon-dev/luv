"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, ChevronRight, Menu, Radio, X } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const navigation = [
  {
    name: "교회소개",
    href: "/about",
    children: [
      { name: "교회비전", href: "/about/vision" },
      { name: "섬기는 분들", href: "/about/leadership/minister" },
      { name: "예배정보", href: "/about/services" },
    ],
  },
  { name: "설교 & 찬양", href: "/sermons" },
  {
    name: "다음세대",
    href: "/education",
    children: [
      { name: "영아부", href: "/education/infants" },
      { name: "유치부", href: "/education/toddlers" },
      { name: "유초등부", href: "/education/elementary" },
      { name: "중고등부", href: "/education/high" },
      { name: "청년부", href: "/education/youth" },
      { name: "브릿지", href: "/education/bridge" },
    ],
  },
  {
    name: "명문소식",
    href: "/news",
    children: [
      { name: "청빙게시판", href: "/news/boards?type=invitation&page=1" },
      { name: "주보", href: "/news/bulletins" },
      { name: "선교지 소식", href: "/news/mission-news" },
      { name: "추천 도서", href: "/news/books" },
      { name: "자료함", href: "/news/resources" },
    ],
  },
  {
    name: "훈련",
    href: "/discipleship",
    children: [
      { name: "새가족", href: "/discipleship/new-family" },
      { name: "맛있는 가정예배", href: "/discipleship/family-worship" },
      { name: "신앙교육", href: "/discipleship/faith-education" },
      { name: "공동체훈련", href: "/discipleship/community-training" },
    ],
  },
];

const MAIN_URL = "/";

/** 쿼리 제외 경로가 현재 경로와 같거나 그 하위면 활성 */
function isActiveHref(pathname: string, href: string) {
  const path = href.split("?")[0];
  return pathname === path || pathname.startsWith(`${path}/`);
}

export function SiteHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const isMainPage = pathname === MAIN_URL;

  useEffect(() => {
    if (!isMainPage) {
      setScrolled(true);
      return;
    }
    const handleScroll = () => setScrolled(window.scrollY > 50);
    handleScroll();
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [isMainPage]);

  return (
    <header
      className={cn(
        "fixed top-0 z-50 w-full transition-all duration-300",
        isMainPage && (scrolled ? "bg-[#0A1E51] shadow-md" : "bg-transparent pt-5"),
        !isMainPage && "bg-[#0A1E51] shadow-md",
      )}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div
          className={cn(
            "flex justify-between transition-all duration-300",
            isMainPage &&
              (scrolled ? "h-16 items-center lg:h-20" : "h-[120px] items-start lg:h-[120px]"),
            !isMainPage && "h-16 items-center lg:h-20",
          )}
        >
          <Link href="/" className="flex items-center gap-3">
            <div
              className={cn(
                "relative h-[100px] w-[100px] origin-center transition-transform duration-300 md:h-[150px] md:w-[150px]",
                isMainPage && (scrolled ? "scale-[0.42]" : "scale-100"),
                !isMainPage && "scale-[0.42]",
              )}
            >
              <Image src="/images/logo.svg" alt="명문교회 로고" fill className="object-contain" />
            </div>
          </Link>

          <nav className="hidden items-center md:flex">
            {navigation.map((item) =>
              item.children ? (
                <div key={item.name} className="group relative">
                  {/* 부모: 클릭하면 홈으로 이동 / hover 시 아래 드롭다운 노출 */}
                  <Link
                    href={item.href}
                    className={cn(
                      "flex items-center gap-1 rounded-md px-5 py-2 text-[20px] font-bold text-white/90 transition-colors hover:bg-white/10 hover:text-white group-hover:bg-white/10 group-hover:text-white",
                    )}
                  >
                    {item.name}
                    <ChevronDown className="h-4 w-4 transition-transform group-hover:rotate-180" />
                  </Link>
                  {/* pt-2: 링크와 패널 사이 hover 끊김 방지용 투명 브릿지 */}
                  <div className="invisible absolute left-1/2 top-full z-50 -translate-x-1/2 pt-2 opacity-0 transition-opacity duration-150 group-hover:visible group-hover:opacity-100">
                    <div className="min-w-[168px] bg-[#0A1E51] p-1 shadow-md">
                      {item.children.map((child) => (
                        <Link
                          key={child.name}
                          href={child.href}
                          className="block whitespace-nowrap px-4 py-2 text-[17px] font-medium text-white/90 transition-colors hover:bg-white/10 hover:text-white"
                        >
                          {child.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <Link
                  key={item.name}
                  href={item.href}
                  className={cn(
                    "rounded-md px-5 py-2 text-[20px] font-bold text-white/90 transition-colors hover:bg-white/10 hover:text-white",
                  )}
                >
                  {item.name}
                </Link>
              ),
            )}
          </nav>

          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild className="md:hidden">
              <Button
                variant="ghost"
                size="icon-sm"
                className="text-white hover:bg-transparent hover:text-white active:bg-transparent aria-expanded:bg-transparent aria-expanded:text-white dark:hover:bg-transparent dark:hover:text-white"
              >
                <Menu className="size-6" />
                <span className="sr-only">메뉴 열기</span>
              </Button>
            </SheetTrigger>
            <SheetContent
              side="right"
              hideClose
              className="w-[86vw] max-w-sm gap-0 border-l-0 bg-white p-0"
            >
              <SheetTitle className="sr-only">전체 메뉴</SheetTitle>
              <div className="flex h-full flex-col">
                {/* 상단: 사이트 헤더와 같은 높이(64px)의 네이비 바 + 흰색 닫기 */}
                <div className="flex h-16 shrink-0 items-center justify-between bg-[#0A1E51] pl-5 pr-2">
                  <SheetClose asChild>
                    <Link href="/" aria-label="홈으로">
                      <Image
                        src="/images/logo_horizon.svg"
                        alt="명문교회 로고"
                        width={96}
                        height={32}
                      />
                    </Link>
                  </SheetClose>
                  <SheetClose className="flex size-11 items-center justify-center text-white/90 outline-none transition-colors hover:text-white focus-visible:ring-2 focus-visible:ring-white/60">
                    <X className="size-6" aria-hidden />
                    <span className="sr-only">메뉴 닫기</span>
                  </SheetClose>
                </div>

                {/* 메뉴: 대분류는 작은 회색 라벨, 하위 메뉴는 2열 — 한 화면에 대부분 보이도록 */}
                <nav className="flex-1 overflow-y-auto px-5 pb-6">
                  {navigation.map((item) => (
                    <section
                      key={item.name}
                      className="border-b border-[#EEF0F3] py-5 last:border-b-0"
                    >
                      {item.children ? (
                        <>
                          <h3 className="mb-2 text-[13px] font-semibold text-[#8B95A1]">
                            {item.name}
                          </h3>
                          <ul className="grid grid-cols-2 gap-x-3">
                            {item.children.map((child) => {
                              const active = isActiveHref(pathname, child.href);
                              return (
                                <li key={child.name}>
                                  <SheetClose asChild>
                                    <Link
                                      href={child.href}
                                      aria-current={active ? "page" : undefined}
                                      className={cn(
                                        "-ml-2 block py-2.5 pl-2 text-[16px] transition-colors active:bg-[#F4F6F9]",
                                        active
                                          ? "border-l-2 border-[#0A1E51] font-bold text-[#0A1E51]"
                                          : "text-[#333D4B]",
                                      )}
                                    >
                                      {child.name}
                                    </Link>
                                  </SheetClose>
                                </li>
                              );
                            })}
                          </ul>
                        </>
                      ) : (
                        <SheetClose asChild>
                          <Link
                            href={item.href}
                            aria-current={isActiveHref(pathname, item.href) ? "page" : undefined}
                            className="flex items-center justify-between py-1 text-[17px] font-bold text-[#0A1E51] active:opacity-70"
                          >
                            {item.name}
                            <ChevronRight className="size-5 text-[#B0B8C1]" aria-hidden />
                          </Link>
                        </SheetClose>
                      )}
                    </section>
                  ))}
                </nav>

                {/* 하단 고정: 자주 찾는 바로가기 */}
                <div className="shrink-0 border-t border-[#EEF0F3] p-4">
                  <a
                    href="https://www.youtube.com/@myungmoonchurch"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-12 items-center justify-center gap-2 bg-[#0A1E51] text-[15px] font-semibold text-white transition-colors active:bg-[#16213D]"
                  >
                    <Radio className="size-[18px]" aria-hidden />
                    유튜브 채널
                  </a>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
