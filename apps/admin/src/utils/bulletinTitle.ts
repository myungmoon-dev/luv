import { format } from "date-fns";
import { parseYmd } from "@/components/common/DatePicker";

const WEEK_ORDINALS = ["첫째", "둘째", "셋째", "넷째", "다섯째"];

/**
 * 주보 제목을 날짜로 자동 생성: "2026-11-01" → "2026년 11월 첫째 주 주보"
 * 주보 날짜는 주일만 선택되므로 "N째 주" = 그 달의 N번째 주일 (= ceil(일/7))
 */
export const getBulletinTitle = (ymd: string) => {
  const d = parseYmd(ymd);
  if (!d) return `${ymd} 주보`;
  const ordinal = WEEK_ORDINALS[Math.ceil(d.getDate() / 7) - 1];
  return `${format(d, "yyyy년 M월")} ${ordinal} 주 주보`;
};
