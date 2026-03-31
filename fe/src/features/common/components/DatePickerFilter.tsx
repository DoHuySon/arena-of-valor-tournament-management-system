import { useState } from "react";

interface DatePickerFilterProps {
    onDateChange?: (dateRange: { start: Date | null; end: Date | null }) => void;
}

type QuickSelectType = "all" | "today" | "tomorrow" | "weekend" | "custom";

export const DatePickerFilter: React.FC<DatePickerFilterProps> = ({ onDateChange }) => {
    const [selectedStartDate, setSelectedStartDate] = useState<Date | null>(null);
    const [selectedEndDate, setSelectedEndDate] = useState<Date | null>(null);
    const [currentMonth, setCurrentMonth] = useState(new Date());
    const [_quickSelect, setQuickSelect] = useState<QuickSelectType>("custom");

    const daysInMonth = new Date(
        currentMonth.getFullYear(),
        currentMonth.getMonth() + 1,
        0
    ).getDate();

    const firstDayOfMonth = new Date(
        currentMonth.getFullYear(),
        currentMonth.getMonth(),
        1
    ).getDay();

    const monthNames = [
        "Tháng 1", "Tháng 2", "Tháng 3", "Tháng 4", "Tháng 5", "Tháng 6",
        "Tháng 7", "Tháng 8", "Tháng 9", "Tháng 10", "Tháng 11", "Tháng 12"
    ];

    const handleDateClick = (day: number) => {
        const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);

        if (!selectedStartDate || (selectedStartDate && selectedEndDate)) {
            // Start new selection
            setSelectedStartDate(date);
            setSelectedEndDate(null);
            setQuickSelect("custom");
        } else {
            // Complete the range
            if (date < selectedStartDate) {
                setSelectedEndDate(selectedStartDate);
                setSelectedStartDate(date);
            } else {
                setSelectedEndDate(date);
            }
        }
    };

    // const handleQuickSelect = (type: QuickSelectType) => {
    //     setQuickSelect(type);
    //     const today = new Date();
    //     today.setHours(0, 0, 0, 0);

    //     switch (type) {
    //         case "all":
    //             setSelectedStartDate(null);
    //             setSelectedEndDate(null);
    //             break;
    //         case "today":
    //             setSelectedStartDate(today);
    //             setSelectedEndDate(today);
    //             break;
    //         case "tomorrow":
    //             const tomorrow = new Date(today);
    //             tomorrow.setDate(tomorrow.getDate() + 1);
    //             setSelectedStartDate(tomorrow);
    //             setSelectedEndDate(tomorrow);
    //             break;
    //         case "weekend":
    //             const currentDay = today.getDay();
    //             const daysUntilSaturday = (6 - currentDay + 7) % 7;
    //             const saturday = new Date(today);
    //             saturday.setDate(today.getDate() + daysUntilSaturday);
    //             const sunday = new Date(saturday);
    //             sunday.setDate(saturday.getDate() + 1);
    //             setSelectedStartDate(saturday);
    //             setSelectedEndDate(sunday);
    //             break;
    //         case "custom":
    //             setSelectedStartDate(null);
    //             setSelectedEndDate(null);
    //             break;
    //     }
    // };

    const handleReset = () => {
        setSelectedStartDate(null);
        setSelectedEndDate(null);
        setQuickSelect("all");
        onDateChange?.({ start: null, end: null });
    };

    const handleApply = () => {
        onDateChange?.({ start: selectedStartDate, end: selectedEndDate });
    };

    const goToPreviousMonth = () => {
        setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1));
    };

    const goToNextMonth = () => {
        setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1));
    };

    const isToday = (day: number) => {
        const today = new Date();
        return (
            day === today.getDate() &&
            currentMonth.getMonth() === today.getMonth() &&
            currentMonth.getFullYear() === today.getFullYear()
        );
    };

    const isSelected = (day: number) => {
        const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
        date.setHours(0, 0, 0, 0);

        if (!selectedStartDate) return false;

        const start = new Date(selectedStartDate);
        start.setHours(0, 0, 0, 0);

        if (!selectedEndDate) {
            return date.getTime() === start.getTime();
        }

        const end = new Date(selectedEndDate);
        end.setHours(0, 0, 0, 0);

        return date.getTime() >= start.getTime() && date.getTime() <= end.getTime();
    };

    const isStartDate = (day: number) => {
        if (!selectedStartDate) return false;
        const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
        date.setHours(0, 0, 0, 0);
        const start = new Date(selectedStartDate);
        start.setHours(0, 0, 0, 0);
        return date.getTime() === start.getTime();
    };

    const isEndDate = (day: number) => {
        if (!selectedEndDate) return false;
        const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
        date.setHours(0, 0, 0, 0);
        const end = new Date(selectedEndDate);
        end.setHours(0, 0, 0, 0);
        return date.getTime() === end.getTime();
    };

    return (
        <div className="p-4">
            {/* Header with month navigation */}
            <div className="flex items-center justify-between mb-4">
                <button
                    onClick={goToPreviousMonth}
                    className="p-1 hover:bg-brand-surface-hover rounded transition-colors"
                >
                    <svg className="w-5 h-5 text-brand-text-main" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                </button>
                <h3 className="text-brand-text-main font-semibold">
                    {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
                </h3>
                <button
                    onClick={goToNextMonth}
                    className="p-1 hover:bg-brand-surface-hover rounded transition-colors"
                >
                    <svg className="w-5 h-5 text-brand-text-main" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                </button>
            </div>

            {/* Day labels */}
            <div className="grid grid-cols-7 gap-1 mb-2">
                {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((day) => (
                    <div key={day} className="text-center text-xs text-brand-text-muted font-medium py-1">
                        {day}
                    </div>
                ))}
            </div>

            {/* Calendar grid */}
            <div className="grid grid-cols-7 gap-1">
                {/* Empty cells for days before month starts */}
                {Array.from({ length: firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1 }).map((_, index) => (
                    <div key={`empty-${index}`} />
                ))}

                {/* Days of the month */}
                {Array.from({ length: daysInMonth }).map((_, index) => {
                    const day = index + 1;
                    const selected = isSelected(day);
                    const start = isStartDate(day);
                    const end = isEndDate(day);
                    const today = isToday(day);

                    return (
                        <button
                            key={day}
                            onClick={() => handleDateClick(day)}
                            className={`
                                aspect-square flex items-center justify-center text-sm transition-colors relative
                                ${
                                    start || end
                                        ? "bg-brand-accent text-white font-bold rounded-lg"
                                        : selected
                                        ? "bg-brand-accent/30 text-brand-text-main"
                                        : today
                                        ? "bg-brand-primary text-white font-bold rounded-lg"
                                        : "text-brand-text-main hover:bg-brand-surface-hover rounded-lg"
                                }
                            `}
                        >
                            {day}
                        </button>
                    );
                })}
            </div>

            {/* Action buttons */}
            <div className="flex gap-2 mt-4 pt-4 border-t border-brand-border">
                <button
                    onClick={handleReset}
                    className="flex-1 px-4 py-2 border border-brand-border rounded-theme text-brand-text-main hover:bg-brand-surface-hover transition-colors text-sm"
                >
                    Thiết lập lại
                </button>
                <button
                    onClick={handleApply}
                    className="flex-1 px-4 py-2 bg-brand-accent rounded-theme text-white hover:bg-brand-accent/90 transition-colors text-sm font-medium"
                >
                    Áp dụng
                </button>
            </div>
        </div>
    );
};
