import { useState } from "react";
import { format, isValid, parse } from "date-fns";
import { ko } from "date-fns/locale";
import { CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "../ui/button";
import { Calendar } from "../ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";

/** 월 이동 화살표: 기본(28px·반투명·16px 아이콘)보다 크고 또렷하게 */
const NAV_BUTTON = cn(
  buttonVariants({ variant: "outline" }),
  // z-10: 뒤에 그려지는 월 제목 줄(relative, w-full)이 버튼을 덮어 클릭을 가로채지 않도록
  "absolute top-0 z-10 size-9 bg-transparent p-0",
);

/** "2026-11-15" → Date (형식이 잘못된 기존 데이터는 undefined) */
export const parseYmd = (value?: string) => {
  if (!value) return undefined;
  const d = parse(value, "yyyy-MM-dd", new Date());
  return isValid(d) ? d : undefined;
};

interface DatePickerProps {
  /** "yyyy-MM-dd" 문자열 */
  value?: string;
  onChange: (value: string) => void;
  /** true면 일요일(주일)만 선택 가능 */
  sundayOnly?: boolean;
  placeholder?: string;
}

/**
 * 버튼 + 달력 팝오버 날짜 선택. 값은 기존 API와 같은 "yyyy-MM-dd" 문자열로 주고받는다.
 * 형식이 잘못된 기존 값은 그대로 보여주고 달력에서 다시 고를 수 있다.
 */
const DatePicker = ({ value, onChange, sundayOnly, placeholder }: DatePickerProps) => {
  const [open, setOpen] = useState(false);
  const selected = parseYmd(value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "border-input flex h-9 w-full items-center gap-2 rounded-md border bg-transparent px-3 py-1 text-left text-sm shadow-sm transition-colors hover:bg-accent",
            !value && "text-muted-foreground",
          )}
        >
          <CalendarIcon className="size-4 shrink-0" />
          {selected
            ? format(selected, "yyyy-MM-dd (EEE)", { locale: ko })
            : value || placeholder || (sundayOnly ? "주일 날짜 선택" : "날짜 선택")}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={selected}
          defaultMonth={selected ?? new Date()}
          disabled={sundayOnly ? { dayOfWeek: [1, 2, 3, 4, 5, 6] } : undefined}
          classNames={{
            month_caption: "flex h-9 justify-center relative items-center w-full",
            button_previous: cn(NAV_BUTTON, "left-1"),
            button_next: cn(NAV_BUTTON, "right-1"),
          }}
          components={{
            Chevron: ({ orientation }) =>
              orientation === "left" ? (
                <ChevronLeft className="size-5" />
              ) : (
                <ChevronRight className="size-5" />
              ),
          }}
          onSelect={(d) => {
            if (!d) return;
            onChange(format(d, "yyyy-MM-dd"));
            setOpen(false);
          }}
        />
        {sundayOnly && (
          <p className="border-t px-3 py-2 text-xs text-muted-foreground">
            주일(일요일)만 선택할 수 있습니다.
          </p>
        )}
      </PopoverContent>
    </Popover>
  );
};

export default DatePicker;
