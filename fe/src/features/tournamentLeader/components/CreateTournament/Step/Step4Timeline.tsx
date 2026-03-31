// src/tournamentLeader/components/tournament/steps/Step4Timeline.tsx
import { FaCalendarAlt, FaPlus, FaTrash } from 'react-icons/fa';
import { DateInputWithPicker } from '../Fields/DateInputWithPicker';
import { validateFormText } from '../tournamentFormValidate';

interface Props {
    timelineFields: any[];
    appendTimeline: (obj: any) => void;
    removeTimeline: (index: number) => void;
    register: any;
    watch: any;
    errors: any;
    today: string;
}

export const Step4Timeline = ({
                                  timelineFields,
                                  appendTimeline,
                                  removeTimeline,
                                  register,
                                  watch,
                                  errors,
                              }: Props) => {
    const tournamentStartDate = watch('registrationOpenDate');
    const tournamentEndDate = watch('endDate');

    // Kiểm tra cả 2 ngày giải đấu đã có chưa
    const isTournamentDateReady = tournamentStartDate && tournamentEndDate;

    return (
        <div>
            <label className="flex items-center text-brand-text-main font-semibold mb-3 text-sm">
                <FaCalendarAlt className="mr-2 text-brand-accent" /> Lịch Trình
            </label>

            {isTournamentDateReady ? (
                <>
                    {timelineFields.map((field, index) => {
                        const startDate = watch(`timelines.${index}.startDate`);

                        // Định dạng ngày cho min/max (YYYY-MM-DD)
                        const formatForInput = (dateStr: string) => {
                            const d = new Date(dateStr);
                            const year = d.getFullYear();
                            const month = String(d.getMonth() + 1).padStart(2, '0');
                            const day = String(d.getDate()).padStart(2, '0');
                            return `${year}-${month}-${day}`;
                        };

                        const minStart = formatForInput(tournamentStartDate);
                        const maxStart = formatForInput(tournamentEndDate);
                        const minEnd = startDate ? formatForInput(startDate) : minStart;

                        return (
                            <div key={field.id} className="mb-4 p-4 bg-brand-surface-soft rounded-theme border border-theme">
                                <div className="space-y-4">
                                    <div>
                                        <label className="text-brand-text-main text-left block text-sm">Tiêu Đề</label>
                                        <input
                                            {...register(`timelines.${index}.title`, {
                                                validate: (v: string | undefined) => validateFormText(v, 'Tiêu đề lịch trình'),
                                            })}
                                            placeholder="Nhập tiêu đề lịch trình..."
                                            className={`input-theme w-full ${
                                                errors.timelines?.[index]?.title ? 'border-error-500 focus:border-error-500 focus:ring-error-500/30' : ''
                                            }`}
                                        />
                                        {errors.timelines?.[index]?.title && (
                                            <p className="mt-2 text-sm text-error-300">{errors.timelines[index].title.message}</p>
                                        )}
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <DateInputWithPicker
                                            label="Ngày Bắt Đầu"
                                            icon={<FaCalendarAlt className="mr-2 text-success-400" />}
                                            register={register(`timelines.${index}.startDate`, {
                                                required: 'Vui lòng chọn ngày bắt đầu lịch trình',
                                                validate: (v: string | undefined) => {
                                                    if (!v) return 'Vui lòng chọn ngày bắt đầu lịch trình';
                                                    const selected = new Date(v);
                                                    const tourStart = new Date(tournamentStartDate);
                                                    const tourEnd = new Date(tournamentEndDate);
                                                    const todayDate = new Date(); todayDate.setHours(0, 0, 0, 0);

                                                    if (selected < todayDate) return 'Không được chọn ngày trong quá khứ';
                                                    if (selected < tourStart) return `Phải sau ngày bắt đầu giải đấu`;
                                                    if (selected > tourEnd) return `Không được vượt quá ngày kết thúc giải đấu`;
                                                    return true;
                                                },
                                            })}
                                            errors={errors.timelines?.[index]?.startDate}
                                            min={minStart}
                                            max={maxStart}
                                        />

                                        <DateInputWithPicker
                                            label="Ngày Kết Thúc (Không bắt buộc)"
                                            icon={<FaCalendarAlt className="mr-2 text-warning-400" />}
                                            register={register(`timelines.${index}.endDate`, {
                                                validate: (v: string | undefined) => {
                                                    if (!v) return true;
                                                    const end = new Date(v);
                                                    const start = startDate ? new Date(startDate) : null;
                                                    const tourStart = new Date(tournamentStartDate);
                                                    const tourEnd = new Date(tournamentEndDate);

                                                    if (start && end <= start) return 'Ngày kết thúc phải sau ngày bắt đầu';
                                                    if (end < tourStart) return 'Phải sau ngày bắt đầu giải đấu';
                                                    if (end > tourEnd) return 'Không được vượt quá ngày kết thúc giải đấu';
                                                    return true;
                                                },
                                            })}
                                            errors={errors.timelines?.[index]?.endDate}
                                            min={minEnd}
                                            max={maxStart}
                                        />
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => removeTimeline(index)}
                                    className="mt-2 px-4 py-2 bg-error-500/10 text-error-300 border border-error-500/30 rounded-theme flex items-center gap-2 hover:bg-error-500/20 transition-all"
                                >
                                    <FaTrash /> Xóa
                                </button>
                            </div>
                        );
                    })}

                    <button
                        type="button"
                        onClick={() => appendTimeline({ title: '', startDate: '', endDate: null })}
                        className="mt-2 px-4 py-2 bg-brand-accent/10 text-brand-accent border border-brand-accent/30 rounded-theme flex items-center gap-2 hover:bg-brand-accent/20 transition-all"
                    >
                        <FaPlus /> Thêm Lịch Trình
                    </button>
                </>
            ) : (
                <div className="p-4 bg-warning-500/10 border border-warning-500/30 rounded-theme text-center">
                    <p className="text-warning-300 text-sm">
                        Vui lòng nhập <strong>Ngày Bắt Đầu</strong> và <strong>Ngày Kết Thúc</strong> của giải đấu ở Bước 1 trước.
                    </p>
                </div>
            )}
        </div>
    );
};