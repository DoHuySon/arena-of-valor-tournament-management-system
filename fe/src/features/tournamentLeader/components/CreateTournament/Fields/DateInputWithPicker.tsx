// src/tournamentLeader/components/tournament/fields/DateInputWithPicker.tsx
import React, { useRef } from 'react';
import { FaCalendarAlt } from 'react-icons/fa';

interface Props {
    label: string;
    icon: React.ReactNode;
    register: any;
    errors?: any;
    min?: string;
    max?: string;
    disabled?: boolean;
    placeholder?: string;
}

export const DateInputWithPicker = ({
                                        label,
                                        icon,
                                        register,
                                        errors,
                                        min,
                                        max,
                                        disabled,
                                        placeholder,
                                    }: Props) => {
    const inputRef = useRef<HTMLInputElement>(null);

    return (
        <div>
            <label className="flex items-center text-brand-text-main font-semibold mb-3 text-sm">
                {icon} {label}
            </label>
            <div className="relative flex gap-2">
                <div className="flex-1">
                    <input
                        type="date"
                        min={min}
                        max={max}
                        disabled={disabled}
                        placeholder={placeholder}
                        {...register}
                        ref={(e) => {
                            register.ref(e);
                            inputRef.current = e;
                        }}
                        style={{ colorScheme: 'light' }}
                        className={`input-theme w-full [&::-webkit-calendar-picker-indicator]:opacity-0 [&::-webkit-calendar-picker-indicator]:cursor-pointer ${
                            errors ? 'border-error-500 focus:border-error-500 focus:ring-error-500/30' : ''
                        } ${disabled ? 'opacity-50 cursor-not-allowed bg-brand-surface-secondary' : ''}`}
                    />
                    {errors && (
                        <p className="mt-2 text-sm text-error-300 font-medium bg-error-500/10 px-3 py-2 rounded-theme border border-error-500/30">
                            {errors.message}
                        </p>
                    )}
                </div>
                <button
                    type="button"
                    onClick={() => inputRef.current?.showPicker()}
                    disabled={disabled}
                    className={`px-4 py-3 bg-brand-surface-secondary border border-theme rounded-theme hover:bg-brand-surface-hover transition-all flex items-center justify-center ${
                        disabled ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                >
                    <FaCalendarAlt className="text-brand-text-main text-lg" />
                </button>
            </div>
        </div>
    );
};