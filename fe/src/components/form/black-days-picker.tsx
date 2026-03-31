import { useState, useMemo } from "react";
import { FiChevronDown } from "react-icons/fi";
import clsx from "clsx";
import Label from "./Label";

type PropsType = {
  id: string;
  selectedDates: string[]; // Array of date strings in YYYY-MM-DD format
  onChange: (dates: string[]) => void;
  label?: string;
  startDate?: string; // YYYY-MM-DD - min date for selection
  endDate?: string; // YYYY-MM-DD - max date for selection
  disabled?: boolean;
};

export default function BlackDaysPicker({
  id,
  selectedDates,
  onChange,
  label,
  startDate,
  endDate,
  disabled = false,
}: PropsType) {
  const [currentMonth, setCurrentMonth] = useState(() => {
    if (startDate) {
      const date = new Date(startDate);
      return { year: date.getFullYear(), month: date.getMonth() };
    }
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  const monthNames = [
    "Tháng 1",
    "Tháng 2",
    "Tháng 3",
    "Tháng 4",
    "Tháng 5",
    "Tháng 6",
    "Tháng 7",
    "Tháng 8",
    "Tháng 9",
    "Tháng 10",
    "Tháng 11",
    "Tháng 12",
  ];
  const dayNames = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

  // Check if a date is within the allowed range
  const isDateSelectable = (dateStr: string): boolean => {
    if (!startDate && !endDate) return false;
    const date = new Date(dateStr);
    if (startDate) {
      const start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
      if (date < start) return false;
    }
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      if (date > end) return false;
    }
    return true;
  };

  // Generate calendar days for current month
  const calendarDays = useMemo(() => {
    const { year, month } = currentMonth;
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const firstDayOfWeek = firstDay.getDay(); // 0 = Sunday
    const startDayOfWeek = firstDayOfWeek === 0 ? 6 : firstDayOfWeek - 1; // Convert to Monday = 0

    const days: (string | null)[] = [];
    // Add empty cells for days before month starts
    for (let i = 0; i < startDayOfWeek; i++) {
      days.push(null);
    }
    // Add dates for the month
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      days.push(dateStr);
    }
    return days;
  }, [currentMonth]);

  const navigateMonth = (direction: "prev" | "next") => {
    setCurrentMonth((prev) => {
      const newDate = new Date(prev.year, prev.month + (direction === "next" ? 1 : -1), 1);
      return { year: newDate.getFullYear(), month: newDate.getMonth() };
    });
  };

  const handleToggleDate = (dateStr: string) => {
    if (disabled || !isDateSelectable(dateStr)) return;
    const isSelected = selectedDates.includes(dateStr);
    if (isSelected) {
      onChange(selectedDates.filter((d) => d !== dateStr));
    } else {
      onChange([...selectedDates, dateStr]);
    }
  };

  const hasRange = Boolean(startDate && endDate);

  return (
    <div>
      {label && <Label htmlFor={id}>{label}</Label>}

      <div className="border border-theme rounded-theme p-3 bg-brand-surface">
        {/* Month Navigation */}
        <div className="flex items-center justify-between mb-3">
          <button
            type="button"
            onClick={() => navigateMonth("prev")}
            disabled={disabled}
            className="p-1 hover:bg-brand-surface-soft rounded-theme disabled:opacity-50 disabled:cursor-not-allowed text-brand-text-muted hover:text-brand-text-main transition-colors"
          >
            <FiChevronDown size={16} className="rotate-90" />
          </button>
          <span className="font-semibold text-sm text-brand-text-main">
            {monthNames[currentMonth.month]} {currentMonth.year}
          </span>
          <button
            type="button"
            onClick={() => navigateMonth("next")}
            disabled={disabled}
            className="p-1 hover:bg-brand-surface-soft rounded-theme disabled:opacity-50 disabled:cursor-not-allowed text-brand-text-muted hover:text-brand-text-main transition-colors"
          >
            <FiChevronDown size={16} className="-rotate-90" />
          </button>
        </div>

        {/* Day Names Header */}
        <div className="grid grid-cols-7 gap-1 mb-2">
          {dayNames.map((day) => (
            <div key={day} className="text-center text-[10px] font-bold text-brand-text-muted uppercase py-1">
              {day}
            </div>
          ))}
        </div>

        {/* Calendar Grid */}
        <div className="grid grid-cols-7 gap-1 text-xs text-center">
          {calendarDays.map((dateStr, i) => {
            if (!dateStr) {
              return <div key={`empty-${i}`} className="aspect-square" />;
            }
            const day = parseInt(dateStr.split("-")[2], 10);
            const isSelectable = isDateSelectable(dateStr);
            const isSelected = selectedDates.includes(dateStr);
            return (
              <div
                key={dateStr}
                onClick={() => handleToggleDate(dateStr)}
                className={clsx(
                  "aspect-square flex items-center justify-center rounded-theme cursor-pointer transition-all",
                  !isSelectable
                    ? "bg-brand-surface-soft text-brand-text-muted cursor-not-allowed opacity-50"
                    : isSelected
                      ? "bg-error-500/20 text-error-300 font-bold ring-1 ring-error-500/40"
                      : "hover:bg-brand-accent-soft text-brand-text-main"
                )}
              >
                {day}
              </div>
            );
          })}
        </div>

        {/* Helper Text */}
        <div className="text-[10px] text-brand-text-muted italic text-center border-t border-theme pt-2 mt-2">
          {hasRange
            ? "Chỉ chọn được những ngày nằm trong khoảng thời gian đã cấu hình."
            : "Hãy chọn ngày bắt đầu & kết thúc ở cấu hình chung để bật chọn ngày nghỉ."}
        </div>
      </div>
    </div>
  );
}

