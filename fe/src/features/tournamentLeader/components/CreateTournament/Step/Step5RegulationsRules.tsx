// src/tournamentLeader/components/tournament/steps/Step5RegulationsRules.tsx
import { FaFileAlt, FaPlus, FaTrash } from 'react-icons/fa';
import { RuleValueInput } from '../Fields/RuleValueInput';
import { validateFormText } from '../tournamentFormValidate';
import { useEffect } from 'react';

const ruleOptions = [
    { value: 'min_age', label: 'Độ tuổi nhỏ nhất', type: 'NUMBER' },
    { value: 'max_age', label: 'Độ tuổi lớn nhất', type: 'NUMBER' },
    { value: 'gender', label: 'Giới tính', type: 'ENUM' },
    // { value: 'residence', label: 'Nơi cư trú', type: 'ARRAY' }, // COMMENTED: Rule về nơi cư trú
    // { value: 'refund', label: 'Hoàn tiền trước thi đấu', type: 'NUMBER' }, // COMMENTED: Rule về hoàn tiền
    // { value: 'ban', label: 'Cấm tuyển thủ vi phạm', type: 'BOOLEAN' }, // COMMENTED: Rule về cấm tuyển thủ
    { value: 'min_team', label: 'Số lượng đội tối thiểu', type: 'NUMBER' },
];

interface Props {
    regulationFields: any[];
    appendRegulation: (obj: any) => void;
    removeRegulation: (index: number) => void;
    ruleFields: any[];
    appendRule: (obj: any) => void;
    removeRule: (index: number) => void;
    register: any;
    watch: any;
    setValue: any;
    errors: any;
    trigger: any;
    clearErrors: any;
}

export const Step5RegulationsRules = ({
                                          regulationFields,
                                          appendRegulation,
                                          removeRegulation,
                                          ruleFields,
                                          appendRule,
                                          removeRule,
                                          register,
                                          watch,
                                          setValue,
                                          errors,
                                          trigger,
                                          clearErrors,
                                      }: Props) => {

    useEffect(() => {
        if (ruleFields.length > 0) {
            setTimeout(() => trigger('rules'), 50);
        }
    }, [ruleFields.length, trigger]);

    return (
        <div className="space-y-8">
            {/* Điều lệ */}
            <div>
                <label className="flex items-center text-brand-text-main font-semibold mb-3 text-sm">
                    <FaFileAlt className="mr-2 text-brand-accent" /> Điều Lệ Giải Đấu
                </label>
                {regulationFields.map((field, index) => (
                    <div key={field.id} className="mb-4 p-4 bg-brand-surface-soft rounded-theme border border-theme">
                        <div className="grid grid-cols-1 gap-4">
                            <div>
                                <label className="text-brand-text-main text-left block text-sm">
                                    Tiêu Đề Điều Lệ <span className="text-error-500">*</span>
                                </label>
                                <input
                                    {...register(`regulations.${index}.ruleTitle`, {
                                        required: 'Tiêu đề là bắt buộc',
                                        validate: (v: string | undefined) => validateFormText(v, 'Tiêu đề điều lệ'),
                                        minLength: { value: 3, message: 'Tiêu đề phải có ít nhất 3 ký tự' },
                                    })}
                                    placeholder="Nhập tiêu đề điều lệ..."
                                    className={`input-theme w-full ${
                                        errors.regulations?.[index]?.ruleTitle ? 'border-error-500 focus:border-error-500 focus:ring-error-500/30' : ''
                                    }`}
                                />
                                {errors.regulations?.[index]?.ruleTitle && (
                                    <p className="mt-1 text-xs text-error-300">
                                        {errors.regulations[index].ruleTitle.message}
                                    </p>
                                )}
                            </div>
                            <div>
                                <label className="text-brand-text-main text-left block text-sm">
                                    Nội Dung Điều Lệ <span className="text-error-500">*</span>
                                </label>
                                <textarea
                                    {...register(`regulations.${index}.ruleContent`, {
                                        required: 'Nội dung là bắt buộc',
                                        validate: (v: string | undefined) => validateFormText(v, 'Nội dung điều lệ'),
                                        minLength: { value: 10, message: 'Nội dung phải có ít nhất 10 ký tự' },
                                    })}
                                    rows={4}
                                    placeholder="Nhập nội dung điều lệ..."
                                    className={`input-theme w-full resize-none ${
                                        errors.regulations?.[index]?.ruleContent ? 'border-error-500 focus:border-error-500 focus:ring-error-500/30' : ''
                                    }`}
                                />
                                {errors.regulations?.[index]?.ruleContent && (
                                    <p className="mt-1 text-xs text-error-300">
                                        {errors.regulations[index].ruleContent.message}
                                    </p>
                                )}
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => removeRegulation(index)}
                            className="mt-2 px-4 py-2 bg-error-500/10 text-error-300 border border-error-500/30 rounded-theme flex items-center gap-2 hover:bg-error-500/20 transition-all"
                        >
                            <FaTrash /> Xóa
                        </button>
                    </div>
                ))}
                <button
                    type="button"
                    onClick={() => appendRegulation({ ruleTitle: '', ruleContent: '' })}
                    className="mt-2 px-4 py-2 bg-brand-accent/10 text-brand-accent border border-brand-accent/30 rounded-theme flex items-center gap-2 hover:bg-brand-accent/20 transition-all"
                >
                    <FaPlus /> Thêm Điều Lệ
                </button>
            </div>

            {/* Quy tắc */}
            <div>
                <label className="flex items-center text-brand-text-main font-semibold mb-3 text-sm">
                    <FaFileAlt className="mr-2 text-brand-accent" /> Quy Tắc Giải Đấu
                </label>
                {ruleFields.map((field, index) => (
                    <div key={field.id} className="mb-6 p-6 bg-brand-surface-soft rounded-theme shadow-theme border border-theme">
                        {/* COMMENTED: Mô tả về chính sách hoàn tiền - chỉ hiển thị khi rule refund được chọn */}
                        {/* <div>
                            <p className="mb-2 text-sm text-brand-text-muted">
                                Với chính sách hoàn tiền trước khi giải đấu diễn ra là người chơi hủy đăng ký trong khoảng từ trước ngày đóng đơn đăng ký<br/>
                                Nhập số tương ứng là số % muốn hoàn lại tiền cọc cho người chơi
                            </p>
                        </div> */}
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                            <div>
                                <label className="text-brand-text-main text-left block font-medium mb-2 text-sm">
                                    Chọn Quy Tắc <span className="text-error-500">*</span>
                                </label>
                                <select
                                    {...register(`rules.${index}.ruleKey`, { required: 'Vui lòng chọn quy tắc' })}
                                    onChange={(e) => {
                                        const opt = ruleOptions.find(o => o.value === e.target.value);
                                        if (opt) {
                                            setValue(`rules.${index}.ruleKey`, e.target.value, { shouldValidate: true, shouldDirty: true });
                                            setValue(`rules.${index}.ruleType`, opt.type, { shouldValidate: true });
                                            setValue(`rules.${index}.value`, opt.type === 'BOOLEAN' ? false : '', { shouldValidate: true, shouldDirty: true });
                                            setValue(`rules.${index}.isRequired`, false, { shouldValidate: true });
                                            clearErrors(`rules.${index}.ruleKey`);
                                            // Trigger validation cho toàn bộ rules array để cập nhật warning
                                            setTimeout(() => {
                                                trigger('rules');
                                                trigger(`rules.${index}.value`);
                                            }, 10);
                                        }
                                    }}
                                    className={`input-theme w-full shadow-sm ${
                                        errors.rules?.[index]?.ruleKey ? 'border-error-500 focus:border-error-500 focus:ring-error-500/30' : ''
                                    }`}
                                >
                                    <option value="">Chọn Quy Tắc</option>
                                    {ruleOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                                </select>
                                {errors.rules?.[index]?.ruleKey && (
                                    <p className="mt-1 text-xs text-error-300">
                                        {errors.rules[index].ruleKey.message}
                                    </p>
                                )}
                            </div>
                            <div className="hidden">
                                <input {...register(`rules.${index}.ruleType`)} readOnly />
                            </div>
                            <div>
                                <label className="text-brand-text-main text-left block font-medium mb-2 text-sm">
                                    Số liệu <span className="text-error-500">*</span>
                                </label>
                                <RuleValueInput index={index} register={register} watch={watch} errors={errors} trigger={trigger} />
                            </div>
                            <div className="lg:col-span-2">
                                <label className="text-brand-text-main text-left block font-medium mb-2 text-sm">
                                    Mô Tả (Gợi ý)
                                </label>
                                <textarea
                                    {...register(`rules.${index}.description`)}
                                    rows={2}
                                    placeholder="Mô tả quy tắc..."
                                    className="input-theme w-full resize-none shadow-sm"
                                />
                            </div>
                            <div className="flex items-center space-x-3">
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input
                                        type="checkbox"
                                        {...register(`rules.${index}.isRequired`)}
                                        className="sr-only peer"
                                    />
                                    <div className="w-11 h-6 bg-brand-surface-secondary peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-brand-accent/30 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-brand-surface after:border-theme after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-accent"></div>
                                </label>
                                <span className="text-brand-text-main font-medium text-sm">
                                    Bắt Buộc <span className="text-error-500">*</span>
                                </span>
                                {errors.rules?.[index]?.isRequired && (
                                    <p className="text-xs text-error-300 mt-1">
                                        {errors.rules[index].isRequired.message}
                                    </p>
                                )}
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => removeRule(index)}
                            className="mt-4 px-4 py-2 bg-error-500/10 text-error-300 border border-error-500/30 rounded-theme flex items-center gap-2 hover:bg-error-500/20 transition-all shadow-sm"
                        >
                            <FaTrash /> Xóa Quy Tắc
                        </button>
                    </div>
                ))}
                <button
                    type="button"
                    onClick={() => {
                        appendRule({ ruleKey: '', ruleType: 'STRING', value: '', description: '', isRequired: false });
                        setTimeout(() => trigger('rules'), 100);
                    }}
                    className="mt-2 px-4 py-2 bg-brand-accent/10 text-brand-accent border border-brand-accent/30 rounded-theme flex items-center gap-2 hover:bg-brand-accent/20 transition-all shadow-sm"
                >
                    <FaPlus /> Thêm Quy Tắc
                </button>
            </div>
        </div>
    );
};