import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { FiChevronDown } from "react-icons/fi";
import Label from "./Label";

type PropsType = {
  id: string;
  value?: string; // HH:mm format
  onChange?: (time: string) => void;
  label?: string;
  placeholder?: string;
  disabled?: boolean;
};

export default function TimePicker({
  id,
  value = "",
  onChange,
  label,
  placeholder = "Chọn giờ",
  disabled = false,
}: PropsType) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [dropdownPosition, setDropdownPosition] = useState<{ top: number; left: number; width: number } | null>(null);

  const hours = Array.from({ length: 24 }, (_, i) => i);
  const minutes = Array.from({ length: 60 }, (_, i) => i);

  // Calculate dropdown position
  useEffect(() => {
    if (isOpen && buttonRef.current) {
      const updatePosition = () => {
        if (buttonRef.current) {
          const rect = buttonRef.current.getBoundingClientRect();
          setDropdownPosition({
            top: rect.bottom + window.scrollY + 4,
            left: rect.left + window.scrollX,
            width: rect.width,
          });
        }
      };

      updatePosition();
      window.addEventListener('scroll', updatePosition, true);
      window.addEventListener('resize', updatePosition);

      return () => {
        window.removeEventListener('scroll', updatePosition, true);
        window.removeEventListener('resize', updatePosition);
      };
    }
  }, [isOpen]);

  // Close picker when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      // Check if click is inside button or container
      if (buttonRef.current?.contains(target) || containerRef.current?.contains(target)) {
        return;
      }
      // Check if click is inside the dropdown portal (has data-time-picker-dropdown attribute)
      if (target.closest('[data-time-picker-dropdown]')) {
        return;
      }
      // Close if click is outside
      setIsOpen(false);
    };

    if (isOpen) {
      // Use setTimeout to avoid immediate close when opening
      const timeoutId = setTimeout(() => {
        document.addEventListener("mousedown", handleClickOutside);
      }, 0);
      return () => {
        clearTimeout(timeoutId);
        document.removeEventListener("mousedown", handleClickOutside);
      };
    }
  }, [isOpen]);

  const formatDisplayTime = (timeStr: string): string => {
    if (!timeStr) return placeholder;
    return timeStr;
  };

  const handleHourSelect = (hour: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const currentMinute = value ? value.split(":")[1] || "00" : "00";
    const newTime = `${String(hour).padStart(2, "0")}:${currentMinute}`;
    onChange?.(newTime);
    // Keep dropdown open so user can select minute
  };

  const handleMinuteSelect = (minute: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const currentHour = value ? value.split(":")[0] || "00" : "00";
    const newTime = `${currentHour}:${String(minute).padStart(2, "0")}`;
    onChange?.(newTime);
    setIsOpen(false);
  };

  return (
    <div>
      {label && <Label htmlFor={id}>{label}</Label>}

      <div ref={containerRef} className="relative">
        <button
          ref={buttonRef}
          type="button"
          id={id}
          onClick={() => !disabled && setIsOpen(!isOpen)}
          disabled={disabled}
          className="h-11 w-full rounded-lg border appearance-none px-4 py-2.5 text-sm shadow-theme-xs placeholder:text-gray-400 focus:outline-hidden focus:ring-3 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 bg-transparent text-gray-800 border-gray-300 focus:border-brand-300 focus:ring-brand-500/20 dark:border-gray-700 dark:focus:border-brand-800 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-between text-left"
        >
          <span className={value ? "text-gray-800 dark:text-white/90" : "text-gray-400 dark:text-white/30"}>
            {formatDisplayTime(value)}
          </span>
          <FiChevronDown size={16} className="text-gray-500 dark:text-gray-400" />
        </button>

        {isOpen && !disabled && dropdownPosition && createPortal(
          <div
            data-time-picker-dropdown
            className="fixed z-[9999] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl p-4"
            style={{
              top: `${dropdownPosition.top}px`,
              left: `${dropdownPosition.left}px`,
              width: `${dropdownPosition.width}px`,
            }}
          >
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">Giờ</label>
                <div className="max-h-48 overflow-y-auto border border-gray-200 dark:border-gray-700 rounded">
                  {hours.map((hour) => {
                    const isSelected = value && value.split(":")[0] === String(hour).padStart(2, "0");
                    return (
                      <button
                        key={hour}
                        type="button"
                        onClick={(e) => handleHourSelect(hour, e)}
                        className={`w-full px-3 py-2 text-sm text-left hover:bg-blue-50 dark:hover:bg-gray-700 transition-colors ${
                          isSelected
                            ? "bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 font-semibold"
                            : "text-gray-700 dark:text-gray-300"
                        }`}
                      >
                        {String(hour).padStart(2, "0")}:00
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">Phút</label>
                <div className="max-h-48 overflow-y-auto border border-gray-200 dark:border-gray-700 rounded">
                  {minutes
                    .filter((_, i) => i % 5 === 0)
                    .map((minute) => {
                      const isSelected = value && value.split(":")[1] === String(minute).padStart(2, "0");
                      return (
                        <button
                          key={minute}
                          type="button"
                          onClick={(e) => handleMinuteSelect(minute, e)}
                          className={`w-full px-3 py-2 text-sm text-left hover:bg-blue-50 dark:hover:bg-gray-700 transition-colors ${
                            isSelected
                              ? "bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 font-semibold"
                              : "text-gray-700 dark:text-gray-300"
                          }`}
                        >
                          {String(minute).padStart(2, "0")}
                        </button>
                      );
                    })}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
      </div>
    </div>
  );
}

