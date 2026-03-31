import { useRef } from "react";
import { FaCalendarAlt } from "react-icons/fa";

interface DatePickerProps {
    label: string;
    value: string;
    onChange: (value: string | undefined) => void;
}

export default function DatePicker({ label, value, onChange }: DatePickerProps) {
    const inputRef = useRef<HTMLInputElement>(null);

    return (
        <div>
            <label className="block mb-2 text-xs text-brand-text-muted">{label}</label>
            <div className="relative flex gap-1">
                <input
                    ref={inputRef}
                    type="date"
                    value={value}
                    onChange={(e) => onChange(e.target.value || undefined)}
                    className="flex-1 input-theme text-sm [color-scheme:dark]"
                />
                <button
                    type="button"
                    onClick={() => inputRef.current?.showPicker()}
                    className="px-3 bg-brand-surface-soft border border-theme rounded-theme hover:bg-brand-surface transition-all flex items-center justify-center"
                >
                    <FaCalendarAlt className="text-brand-text-muted text-sm" />
                </button>
            </div>
        </div>
    );
}
