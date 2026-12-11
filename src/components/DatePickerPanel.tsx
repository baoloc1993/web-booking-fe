import { useEffect, useMemo, useRef, useState } from "react";
import { Calendar } from "antd";
import type { CalendarProps } from "antd";
import viVNCalendar from "antd/es/calendar/locale/vi_VN";
import type { Dayjs } from "dayjs";
import { ChevronLeft, ChevronRight } from "lucide-react";

const WEEKDAYS_SHORT = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
const WEEKDAYS_LONG = ["Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy"];

const ROOT_CLASS_BASE = [
  "w-full! max-w-full! rounded-[10px]! bg-[var(--color-surface)]!",
  "p-[10px_10px_16px]! box-border! font-[inherit]!",
  "text-[length:var(--text-base)]! text-[color:var(--color-text)]!",
  "max-[719px]:max-w-[calc(100vw_-_48px)]!",

  "[&_.ant-picker-panel]:border-0! [&_.ant-picker-panel]:rounded-none! [&_.ant-picker-panel]:bg-transparent!",

  "[&_.ant-picker-date-panel]:w-full! [&_.ant-picker-date-panel]:p-0!",
  "[&_.ant-picker-body]:w-full! [&_.ant-picker-body]:p-0!",

  "[&_.ant-picker-content]:w-full! [&_.ant-picker-content]:h-auto! [&_.ant-picker-content]:table-fixed!",

  "[&_.ant-picker-content_th]:h-[44px]! [&_.ant-picker-content_th]:px-[2px]! [&_.ant-picker-content_th]:py-0!",
  "[&_.ant-picker-content_th]:font-normal! [&_.ant-picker-content_th]:text-[length:min(var(--text-xs),2.7vw)]!",
  "[&_.ant-picker-content_th]:leading-none! [&_.ant-picker-content_th]:text-[color:var(--color-text-faint)]!",
  "[&_.ant-picker-content_th]:text-center! [&_.ant-picker-content_th]:whitespace-nowrap!",

  "[&_.ant-picker-cell]:p-0! [&_.ant-picker-cell]:text-inherit! [&_.ant-picker-cell]:bg-transparent!",
  "[&_.ant-picker-cell]:no-underline! [&_.ant-picker-cell]:cursor-pointer!",
  "[&_.ant-picker-cell-disabled]:p-0! [&_.ant-picker-cell-disabled]:text-inherit! [&_.ant-picker-cell-disabled]:bg-transparent!",
  "[&_.ant-picker-cell-disabled]:no-underline! [&_.ant-picker-cell-disabled]:cursor-default!",

  "[&_.ant-picker-cell::before]:content-none! [&_.ant-picker-cell::before]:hidden! [&_.ant-picker-cell::before]:bg-transparent!",
  "[&_.ant-picker-cell::after]:content-none! [&_.ant-picker-cell::after]:hidden! [&_.ant-picker-cell::after]:bg-transparent!",
].join(" ");

function monthNavClass() {
  return [
    "relative w-[32px] h-[32px] border-0 bg-transparent",
    "inline-flex items-center justify-center text-[color:var(--color-text)]",
    "after:content-[''] after:absolute after:-inset-[6px]",
    "disabled:opacity-30 disabled:cursor-default",
    "[&_svg]:w-[16px] [&_svg]:h-[23px]",
  ].join(" ");
}

function dateCellClass(departure: boolean, isSelected: boolean) {
  const base = [
    "relative z-0 h-[56px] flex items-center justify-center",
    "text-[length:var(--text-base)] leading-none",
  ];

  if (departure) {
    base.push("no-underline font-bold text-[color:var(--color-on-primary)]");
  } else {
    base.push("line-through text-[color:var(--color-text-outside)]");
  }

  if (departure) {
    base.push(
      "before:content-[''] before:absolute before:z-[-1]",
      "before:w-[min(52px,100%)] before:aspect-square before:rounded-full",
      isSelected ? "before:bg-[var(--date-selected-bg)]" : "before:bg-[var(--color-date-active)]",
    );
  }

  return base.join(" ");
}

export default function DatePickerPanel({
  month,
  selected,
  isDeparture,
  canPrev,
  canNext,
  onSelect,
  onMonthChange,
  bordered = true,
  selectedColor,
}: {
  month: Dayjs;
  selected: Dayjs | null;
  isDeparture: (date: Dayjs) => boolean;
  canPrev: boolean;
  canNext: boolean;
  onSelect: (date: Dayjs) => void;
  onMonthChange: (month: Dayjs) => void;
  /** Viền/bóng khung ngoài — tắt khi component đã nằm trong một khung khác (vd popover) đã có viền riêng. */
  bordered?: boolean;
  /** Màu vòng tròn của ngày đang chọn — mặc định theo token thiết kế, có thể ghi đè theo ngữ cảnh dùng. */
  selectedColor?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isSmall, setIsSmall] = useState(false);

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setIsSmall(entry.contentRect.width < 390);
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const calendarLocale = useMemo<CalendarProps<Dayjs>["locale"]>(() => ({
    ...viVNCalendar,
    lang: {
      ...viVNCalendar.lang,
      shortWeekDays: isSmall ? WEEKDAYS_SHORT : WEEKDAYS_LONG,
    },
  }), [isSmall]);

  const rootClassName = [
    ROOT_CLASS_BASE,
    bordered && "shadow-[inset_0_0_0_1px_var(--color-border-soft)]!",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div ref={containerRef} className="w-full">
      <Calendar
        className={rootClassName}
        style={{ "--date-selected-bg": selectedColor ?? "var(--color-date-selected)" } as React.CSSProperties}
        fullscreen={false}
        locale={calendarLocale}
        value={month}
        disabledDate={(date) => !isDeparture(date)}
        onSelect={(date) => onSelect(date)}
        headerRender={() => (
          <div className="min-h-[50px] px-[12px] py-0 flex items-center justify-between">
            <button
              type="button"
              className={monthNavClass()}
              aria-label="Tháng trước"
              disabled={!canPrev}
              onClick={() => onMonthChange(month.subtract(1, "month"))}
            >
              <ChevronLeft size={16} aria-hidden="true" />
            </button>

            <span className="font-normal text-[length:var(--text-lg)] uppercase">
              {month.format("[Tháng] M")}
            </span>

            <button
              type="button"
              className={monthNavClass()}
              aria-label="Tháng sau"
              disabled={!canNext}
              onClick={() => onMonthChange(month.add(1, "month"))}
            >
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
        )}
        fullCellRender={(date) => {
          const departure = isDeparture(date);
          const isSelected = departure && !!selected?.isSame(date, "day");
          return <div className={dateCellClass(departure, isSelected)}>{date.date()}</div>;
        }}
      />
    </div>
  );
}
