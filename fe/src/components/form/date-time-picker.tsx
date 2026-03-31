import { useEffect, useRef } from "react";
import flatpickr from "flatpickr";
import "flatpickr/dist/flatpickr.css";
import Label from "./Label";
import { CalenderIcon } from "../../icons";
//import Hook = flatpickr.Options.Hook;
import DateOption = flatpickr.Options.DateOption;

type PropsType = {
  id: string;
  onChange?: (dateStr: string) => void;
  defaultDate?: DateOption;
  label?: string;
  placeholder?: string;
  disabled?: boolean;
  minDate?: string; // YYYY-MM-DD format
  value?: string; // YYYY-MM-DD format
};

export default function DateTimePicker({
  id,
  onChange,
  label,
  defaultDate,
  placeholder = "Chọn ngày",
  disabled = false,
  minDate,
  value,
}: PropsType) {
  const flatpickrRef = useRef<flatpickr.Instance | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!inputRef.current) return;

    const options: flatpickr.Options.Options = {
      mode: "single",
      static: false, // Use dropdown calendar (not inline)
      monthSelectorType: "static",
      dateFormat: "Y-m-d",
      defaultDate: value || defaultDate,
      onChange: onChange
        ? (_selectedDates, dateStr) => {
            if (dateStr) {
              onChange(dateStr);
            }
          }
        : undefined,
      disableMobile: true, // Use desktop version
      appendTo: document.body, // Append calendar to body to avoid layout issues
      onOpen: () => {
        // Set high z-index when calendar opens
        const calendarElement = document.querySelector('.flatpickr-calendar.open');
        if (calendarElement) {
          (calendarElement as HTMLElement).style.zIndex = '9999';
        }
      },
    };

    if (minDate) {
      options.minDate = minDate;
    }

    flatpickrRef.current = flatpickr(inputRef.current, options);

    return () => {
      if (flatpickrRef.current) {
        flatpickrRef.current.destroy();
      }
    };
  }, [onChange, defaultDate, minDate, value, id]);

  // Update value when prop changes
  useEffect(() => {
    if (flatpickrRef.current && value) {
      flatpickrRef.current.setDate(value, false);
    }
  }, [value]);

  return (
    <div>
      {label && <Label htmlFor={id}>{label}</Label>}

      <div className="relative">
        <input
          ref={inputRef}
          id={id}
          placeholder={placeholder}
          disabled={disabled}
          className="h-11 w-full rounded-lg border appearance-none px-4 py-2.5 text-sm shadow-theme-xs placeholder:text-gray-400 focus:outline-hidden focus:ring-3 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 bg-transparent text-gray-800 border-gray-300 focus:border-brand-300 focus:ring-brand-500/20 dark:border-gray-700 dark:focus:border-brand-800 disabled:opacity-50 disabled:cursor-not-allowed"
        />

        <span className="absolute text-gray-500 -translate-y-1/2 pointer-events-none right-3 top-1/2 dark:text-gray-400">
          <CalenderIcon className="size-6" />
        </span>
      </div>
    </div>
  );
}
