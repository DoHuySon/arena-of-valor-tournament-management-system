// src/tournamentLeader/components/tournament/steps/Step3Prizes.tsx
import { FaTrophy, FaPlus, FaTrash } from 'react-icons/fa';
import { validateFormText } from '../tournamentFormValidate';

interface Props {
    prizeFields: any[];
    appendPrize: (obj: any) => void;
    removePrize: (index: number) => void;
    register: any;
    errors: any;
}

export const Step3Prizes = ({
                                prizeFields,
                                appendPrize,
                                removePrize,
                                register,
                                errors,
                            }: Props) => {
    // Định nghĩa hạng cho từng giải thưởng (1, 2, 3, 3)
    const getRankForIndex = (index: number): number => {
        const ranks = [1, 2, 3, 3];
        return ranks[index] || index + 1;
    };

    // Tên hiển thị cho từng hạng
    const getRankLabel = (index: number): string => {
        const labels = ['Giải Nhất', 'Giải Nhì', 'Giải Ba (1)', 'Giải Ba (2)'];
        return labels[index] || `Hạng ${index + 1}`;
    };

    // Giới hạn tối đa 4 giải thưởng
    const MAX_PRIZES = 4;
    const canAddMore = prizeFields.length < MAX_PRIZES;

    return (
        <div>
            <label className="flex items-center text-brand-text-main font-semibold mb-3 text-sm">
                <FaTrophy className="mr-2 text-brand-accent" /> Giải Thưởng
            </label>

            <div className="mb-3 text-sm text-brand-text-secondary">
                Tối đa {MAX_PRIZES} giải thưởng (Nhất, Nhì, Ba, Ba)
            </div>

            {prizeFields.map((field, index) => (
                <div key={field.id} className="mb-4 p-4 bg-brand-surface-soft rounded-theme border border-theme">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* HẠNG - Hiển thị theo cấu trúc 1, 2, 3, 3 */}
                        <div>
                            <label className="text-brand-text-main text-left block text-sm">Hạng</label>
                            <div className="w-full px-4 py-3 bg-brand-surface-secondary border border-theme rounded-theme text-brand-text-main font-medium flex items-center">
                                {getRankLabel(index)}
                                <input
                                    {...register(`prizes.${index}.rank`)}
                                    type="hidden"
                                    value={getRankForIndex(index)}
                                />
                            </div>
                        </div>

                        {/* TÊN GIẢI THƯỞNG - BẮT BUỘC */}
                        <div>
                            <label className="text-brand-text-main text-left block text-sm">
                                Tên Giải Thưởng <span className="text-error-500">*</span>
                            </label>
                            <input
                                {...register(`prizes.${index}.prizeName`, {
                                    required: 'Tên giải thưởng là bắt buộc',
                                    validate: (v: string | undefined) => validateFormText(v, 'Tên giải thưởng'),
                                })}
                                placeholder="VD: Cup, Phiếu giảm giá, ..."
                                className={`input-theme w-full ${
                                    errors.prizes?.[index]?.prizeName ? 'border-error-500 focus:border-error-500 focus:ring-error-500/30' : ''
                                }`}
                            />
                            {errors.prizes?.[index]?.prizeName && (
                                <p className="mt-1 text-xs text-error-300">
                                    {errors.prizes[index].prizeName.message}
                                </p>
                            )}
                        </div>

                        {/* SỐ TIỀN - GỢI Ý */}
                        <div>
                            <label className="text-brand-text-main text-left block text-sm">
                                Số Tiền (Tối thiểu 2,000 VND)
                            </label>
                            <input
                                {...register(`prizes.${index}.amount`, {
                                    validate: (value: any) => {
                                        // Nếu không nhập gì thì bỏ qua (vì không bắt buộc)
                                        if (!value || value === '') return true;

                                        // Kiểm tra phải là số
                                        const numValue = Number(value);
                                        if (isNaN(numValue)) {
                                            return 'Số tiền phải là số hợp lệ';
                                        }

                                        // Kiểm tra phải là số nguyên
                                        if (!Number.isInteger(numValue)) {
                                            return 'Số tiền phải là số nguyên (không có số thập phân)';
                                        }

                                        // Kiểm tra phải >= 2000
                                        if (numValue > 0 && numValue < 2000) {
                                            return 'Số tiền phải lớn hơn hoặc bằng 2,000 VND';
                                        }

                                        // Kiểm tra phải là số dương
                                        if (numValue < 0) {
                                            return 'Số tiền phải lớn hơn hoặc bằng 0';
                                        }

                                        // Kiểm tra không được bắt đầu bằng số 0 (trừ số 0)
                                        const valueString = String(value).trim();
                                        if (valueString.length > 1 && valueString.startsWith('0')) {
                                            return 'Số tiền không được bắt đầu bằng số 0';
                                        }

                                        return true;
                                    }
                                })}
                                type="number"
                                min="0"
                                step="1"
                                onInput={(e) => {
                                    const input = e.target as HTMLInputElement;
                                    let value = input.value;

                                    // Loại bỏ số 0 ở đầu (trừ trường hợp chỉ nhập "0")
                                    if (value.length > 1 && value.startsWith('0')) {
                                        value = value.replace(/^0+/, '');
                                        input.value = value;
                                    }
                                }}
                                onKeyDown={(e) => {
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
                                }}
                                onPaste={(e) => {
                                    // Lấy nội dung paste
                                    const pasteData = e.clipboardData.getData('text');

                                    // Kiểm tra nếu không phải toàn số thì chặn
                                    if (!/^\d+$/.test(pasteData)) {
                                        e.preventDefault();
                                    }
                                }}
                                placeholder="VD: 1000000 (VND)"
                                className={`input-theme w-full ${
                                    errors.prizes?.[index]?.amount ? 'border-error-500 focus:border-error-500 focus:ring-error-500/30' : ''
                                }`}
                            />
                            {errors.prizes?.[index]?.amount && (
                                <p className="mt-1 text-xs text-error-300">
                                    {errors.prizes[index].amount.message}
                                </p>
                            )}
                        </div>

                        {/* MÔ TẢ - GỢI Ý */}
                        <div>
                            <label className="text-brand-text-main text-left block text-sm">
                                Mô Tả
                            </label>
                            <input
                                {...register(`prizes.${index}.description`)}
                                // placeholder="VD: Cúp + tiền mặt..."
                                className="input-theme w-full"
                            />
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => removePrize(index)}
                        className="mt-3 px-4 py-2 bg-error-500/10 text-error-300 border border-error-500/30 rounded-theme flex items-center gap-2 hover:bg-error-500/20 transition-all text-sm"
                    >
                        <FaTrash /> Xóa giải thưởng
                    </button>
                </div>
            ))}

            {/* NÚT THÊM GIẢI THƯỞNG - Ẩn khi đạt 4 giải */}
            {canAddMore ? (
                <button
                    type="button"
                    onClick={() =>
                        appendPrize({
                            rank: getRankForIndex(prizeFields.length),
                            prizeName: '',
                            amount: null,
                            description: '',
                        })
                    }
                    className="mt-4 px-5 py-2.5 bg-brand-accent/10 text-brand-accent border border-brand-accent/30 rounded-theme flex items-center gap-2 hover:bg-brand-accent/20 transition-all font-medium"
                >
                    <FaPlus /> Thêm Giải Thưởng ({prizeFields.length}/{MAX_PRIZES})
                </button>
            ) : (
                <div className="mt-4 px-5 py-2.5 bg-brand-surface-soft text-brand-text-muted border border-theme rounded-theme flex items-center gap-2 font-medium">
                    <FaTrophy /> Đã đạt giới hạn {MAX_PRIZES} giải thưởng
                </div>
            )}
        </div>
    );
};