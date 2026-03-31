// src/tournamentLeader/components/tournament/fields/RuleValueInput.tsx
import React, { useEffect } from 'react';

interface Props {
    index: number;
    register: any;
    watch: any;
    errors: any;
    trigger: any;
}

export const RuleValueInput = ({ index, register, watch, errors, trigger }: Props) => {
    const type = watch(`rules.${index}.ruleType`);
    const ruleKey = watch(`rules.${index}.ruleKey`);

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') e.preventDefault();

        // Chỉ áp dụng cho input number
        if (type === 'NUMBER') {
            // Chỉ cho phép: số (0-9), Backspace, Delete, Tab, Escape, Enter, mũi tên
            const allowedKeys = ['Backspace', 'Delete', 'Tab', 'Escape', 'Enter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];

            // Cho phép Ctrl+A, Ctrl+C, Ctrl+V, Ctrl+X
            if (e.ctrlKey || e.metaKey) {
                return;
            }

            // Ngăn các ký tự không phải số
            if (!allowedKeys.includes(e.key) && (e.key < '0' || e.key > '9')) {
                e.preventDefault();
            }
        }
    };

    const handlePaste = (e: React.ClipboardEvent) => {
        // Chỉ áp dụng cho input number
        if (type === 'NUMBER') {
            // Lấy nội dung paste
            const pasteData = e.clipboardData.getData('text');

            // Kiểm tra nếu không phải toàn số thì chặn
            if (!/^\d+$/.test(pasteData)) {
                e.preventDefault();
            }
        }
    };

    // Helper validate
    const validateNumber = (value: number | undefined, min: number, max: number, message: string): true | string => {
        if (value == null || value === 0) return true; // cho phép rỗng
        if (isNaN(value)) return 'Vui lòng nhập số hợp lệ';
        if (value < min || value > max) return message;
        return true;
    };

    // QUAN TRỌNG: Trigger validate khi type hoặc ruleKey thay đổi
    useEffect(() => {
        if (trigger && type === 'NUMBER' && ruleKey) {
            setTimeout(() => trigger(`rules.${index}.value`), 0);
        }
    }, [type, ruleKey, trigger, index]);

    // QUAN TRỌNG: Trigger khi người dùng nhập (dùng input event)
    const handleInput = () => {
        if (trigger && type === 'NUMBER') {
            setTimeout(() => trigger(`rules.${index}.value`), 0);
        }
    };

    switch (type) {
        case 'BOOLEAN':
            return (
                <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" {...register(`rules.${index}.value`)} className="sr-only peer" />
                    <div className="w-11 h-6 bg-brand-surface-secondary peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-brand-accent/30 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-brand-surface after:border-theme after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-accent"></div>
                </label>
            );

        case 'NUMBER':
            return (
                <div>
                    <input
                        type="number"
                        {...register(`rules.${index}.value`, {
                            valueAsNumber: true,
                            validate: (value: number | undefined) => {
                                const numberOfTeam = watch('numberOfTeam');
                                if (value == null) return true;

                                if (ruleKey === 'refund') {
                                    return validateNumber(value, 1, 100, 'Phần trăm hoàn tiền phải từ 1 đến 100');
                                }
                                if (ruleKey === 'min_age') {
                                    return validateNumber(value, 16, 99, 'Độ tuổi nhỏ nhất phải từ 16 đến 99');
                                }
                                if (ruleKey === 'max_age') {
                                    return validateNumber(value, 16, 99, 'Độ tuổi lớn nhất phải từ 16 đến 99');
                                }
                                if (ruleKey === 'min_team') {
                                    if (!numberOfTeam) {
                                        return 'Vui lòng chọn số đội ở Bước 1 trước';
                                    }
                                    if (value > numberOfTeam) {
                                        return `Số lượng đội tối thiểu không được lớn hơn số đội đã chọn (${numberOfTeam} đội)`;
                                    }
                                    if (value < 2) {
                                        return 'Số lượng đội tối thiểu phải ít nhất là 2';
                                    }
                                    return true;
                                }
                                return true;
                            },
                        })}
                        min={ruleKey === 'refund' ? 1 : ['min_age', 'max_age'].includes(ruleKey) ? 16 : undefined}
                        max={ruleKey === 'refund' ? 100 : ['min_age', 'max_age'].includes(ruleKey) ? 99 : undefined}
                        step="1"
                        className={`input-theme w-full shadow-sm ${
                            errors.rules?.[index]?.value ? 'border-error-500 focus:border-error-500 focus:ring-error-500/30' : ''
                        }`}
                        onKeyDown={handleKeyDown}
                        onPaste={handlePaste}
                        onInput={handleInput}
                    />
                    {errors.rules?.[index]?.value && (
                        <p className="mt-2 text-sm text-error-300">{errors.rules[index].value.message}</p>
                    )}
                </div>
            );

        case 'ENUM':
            return (
                <select
                    {...register(`rules.${index}.value`)}
                    className="input-theme w-full shadow-sm"
                    onKeyDown={handleKeyDown}>
                    <option value="">Chọn</option>
                    <option value="male">Nam</option>
                    <option value="female">Nữ</option>
                    <option value="any">Bất kỳ</option>
                </select>
            );

        case 'ARRAY':
            return (
                <input
                    type="text"
                    {...register(`rules.${index}.value`)}
                    placeholder="VD: vietnam,asia (ngăn cách bằng dấu phẩy)"
                    className="input-theme w-full shadow-sm"
                    onKeyDown={handleKeyDown}
                />
            );

        default:
            return (
                <input
                    type="text"
                    {...register(`rules.${index}.value`)}
                    className="input-theme w-full shadow-sm"
                    onKeyDown={handleKeyDown}
                />
            );
    }
};