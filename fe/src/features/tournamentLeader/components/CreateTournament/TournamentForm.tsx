// src/tournamentLeader/components/tournament/TournamentForm.tsx
import { useState, useEffect } from 'react';
import { useForm, useFieldArray, useWatch } from 'react-hook-form';
import { Step1BasicInfo } from './Step/Step1BasicInfo';
import { Step3Prizes } from './Step/Step3Prizes';
import { Step4Timeline } from './Step/Step4Timeline';
import { Step5RegulationsRules } from './Step/Step5RegulationsRules';
import { Step6Summary } from './Step/Step6Summary';
import { ProgressBar } from './Ui/ProgressBar';
import { FaTrophy } from 'react-icons/fa';

import type { TournamentFormData } from './tournamentFormTypes';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const steps = [
    { id: 1, title: 'Thông Tin Cơ Bản' },
    { id: 2, title: 'Giải Thưởng' },
    { id: 3, title: 'Lịch Trình' },
    { id: 4, title: 'Điều Lệ & Quy Tắc' },
    { id: 5, title: 'Xem Lại & Tạo giải đấu mới' },
];

interface Props {
    onSubmit: (data: TournamentFormData) => Promise<void>;
    isRegistrationFeeEnabled: boolean;
    setIsRegistrationFeeEnabled: (v: boolean) => void;
}

export const CreateTournamentForm = ({
    onSubmit,
    isRegistrationFeeEnabled,
    setIsRegistrationFeeEnabled,
}: Props) => {
    const [currentStep, setCurrentStep] = useState(1);
    const [bannerPreview, setBannerPreview] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [visitedSteps, setVisitedSteps] = useState<Set<number>>(new Set([1]));
    const [warningMessages, setWarningMessages] = useState<{ [step: number]: string }>({});
    const [infoMessages, setInfoMessages] = useState<{ [step: number]: string }>({});

    const {
        register,
        control,
        handleSubmit,
        watch,
        setValue,
        clearErrors,
        trigger,
        formState: { errors },
    } = useForm<TournamentFormData>({
        mode: 'onChange',
        defaultValues: {
            prizes: [],
            timelines: [],
            regulations: [],
            rules: [],
            bannerUrl: '',
        },
    });

    const { fields: prizeFields, append: appendPrize, remove: removePrize } = useFieldArray({ control, name: 'prizes' });
    const { fields: timelineFields, append: appendTimeline, remove: removeTimeline } = useFieldArray({ control, name: 'timelines' });
    const { fields: regulationFields, append: appendRegulation, remove: removeRegulation } = useFieldArray({ control, name: 'regulations' });
    const { fields: ruleFields, append: appendRule, remove: removeRule } = useFieldArray({ control, name: 'rules' });

    const today = new Date().toISOString().split('T')[0];
    const prizes = useWatch({ control, name: 'prizes', defaultValue: [] });
    const timelines = useWatch({ control, name: 'timelines', defaultValue: [] });
    const regulations = useWatch({ control, name: 'regulations', defaultValue: [] });
    const rules = useWatch({ control, name: 'rules', defaultValue: [] });

    const ruleOptions = [
        { value: 'min_age', label: 'Độ tuổi nhỏ nhất', type: 'NUMBER' },
        { value: 'max_age', label: 'Độ tuổi lớn nhất', type: 'NUMBER' },
        { value: 'gender', label: 'Giới tính', type: 'ENUM' },
        { value: 'residence', label: 'Nơi cư trú', type: 'ARRAY' },
        { value: 'refund', label: 'Hoàn tiền trước thi đấu', type: 'NUMBER' },
        { value: 'ban', label: 'Cấm tuyển thủ vi phạm', type: 'BOOLEAN' },
        { value: 'min_team', label: 'Số lượng đội tối thiểu', type: 'NUMBER' },
    ];

    useEffect(() => {
        const warnings: { [step: number]: string } = {};
        const infos: { [step: number]: string } = {};

        // === STEP 1: BẮT BUỘC (gồm cả thông tin cơ bản, địa điểm, banner) ===
        const missingRequired1: string[] = [];
        if (!watch('title')?.trim()) missingRequired1.push('tên giải');
        if (!watch('organizationUnit')?.trim()) missingRequired1.push('đơn vị tổ chức');
        if (!watch('numberOfTeam')) missingRequired1.push('số đội');
        if (!watch('season')?.trim()) missingRequired1.push('mùa giải');
        if (!watch('publishDate')) missingRequired1.push('ngày công bố');
        if (!watch('registrationOpenDate')) missingRequired1.push('thời gian mở đăng ký');
        if (!watch('registrationCloseDate')) missingRequired1.push('thời gian đóng đăng ký');
        if (!watch('ongoingStartDate')) missingRequired1.push('ngày bắt đầu thi đấu');
        if (!watch('endDate')) missingRequired1.push('ngày kết thúc');
        if (!watch('competitionLocation')?.trim()) missingRequired1.push('địa điểm');
        //if (!watch('bannerUrl')?.trim()) missingRequired1.push('banner');
        if (watch('numberOfTeam') != null && watch('numberOfTeam') < 3) { missingRequired1.push('số đội (phải ≥ 3)'); }

        if (isRegistrationFeeEnabled && (watch('registrationFee') ?? 0) <= 0) {
            missingRequired1.push('phí tham gia');
        }
        if (missingRequired1.length > 0) {
            warnings[1] = `Thiếu: ${missingRequired1.join(', ')}`;
        }

        const missingInfo1: string[] = [];
        if (!isRegistrationFeeEnabled) missingInfo1.push('phí tham gia');
        if (!watch('description')?.trim()) missingInfo1.push('mô tả');
        if (missingInfo1.length > 0) {
            infos[1] = `Gợi ý: ${missingInfo1.join(', ')}`;
        }

        // === STEP 2: Giải thưởng (không bắt buộc) ===
        if (!prizes || prizes.length === 0) {
            // GỢI Ý → infoMessages → KHÔNG ảnh hưởng màu
            infos[2] = 'Chưa có giải thưởng';
        } else {
            const missingRequired: string[] = [];
            const missingInfo: string[] = [];

            prizes.forEach((prize: any, index: number) => {
                const rank = index + 1;

                // BẮT BUỘC: prizeName
                if (!prize.prizeName?.trim()) {
                    missingRequired.push(`hạng ${rank}`);
                }

                // GỢI Ý: amount + description
                if (!prize.amount || prize.amount <= 0) {
                    missingInfo.push(`hạng ${rank} (số tiền)`);
                }
                if (!prize.description?.trim()) {
                    missingInfo.push(`hạng ${rank} (mô tả)`);
                }
            });

            if (missingRequired.length > 0) {
                warnings[2] = `Thiếu tên giải thưởng: ${missingRequired.join(', ')}`;
            }

            if (missingInfo.length > 0 && !warnings[2]) {
                infos[2] = `Gợi ý: ${missingInfo.join(', ')}`;
            }
        }

        // === STEP 3: Lịch trình (không bắt buộc) ===
        if (!timelines || timelines.length === 0) {
            infos[3] = 'Chưa có lịch trình';
        } else {
            const missingRequired: string[] = [];
            const missingInfo: string[] = [];

            timelines.forEach((item: any, index: number) => {
                const no = index + 1;

                // BẮT BUỘC: tiêu đề + ngày bắt đầu
                if (!item.title?.trim()) missingRequired.push(`lịch ${no} (tiêu đề)`);
                if (!item.startDate) missingRequired.push(`lịch ${no} (ngày bắt đầu)`);

                // GỢI Ý: ngày kết thúc
                if (!item.endDate) missingInfo.push(`lịch ${no} (ngày kết thúc)`);
            });

            if (missingRequired.length > 0) {
                warnings[3] = `Thiếu: ${missingRequired.join(', ')}`;
            }

            if (missingInfo.length > 0 && !warnings[3]) {
                infos[3] = `Gợi ý: ${missingInfo.join(', ')}`;
            }
        }
        // === STEP 4: Điều lệ & Quy tắc (không bắt buộc) ===
        if (!regulations || regulations.length === 0) {
            infos[4] = 'Chưa có điều lệ';
        }
        if (!rules || rules.length === 0) {
            const current = infos[4] || '';
            infos[4] = current ? `${current}, Chưa có quy tắc` : 'Chưa có quy tắc';
        }

        if (regulations && regulations.length > 0) {
            const missingReg: string[] = [];
            regulations.forEach((r: any, i: number) => {
                if (!r.ruleTitle?.trim()) missingReg.push(` ${i + 1} (tiêu đề)`);
                if (!r.ruleContent?.trim()) missingReg.push(` ${i + 1} (nội dung)`);
            });
            if (missingReg.length > 0) {
                const current = warnings[4] || '';
                warnings[4] = current ? `${current}, Thiếu điều lệ: ${missingReg.join(', ')}` : `Thiếu điều lệ: ${missingReg.join(', ')}`;
            }
        }

        if (rules && rules.length > 0) {
            const missingRuleKey: string[] = [];
            const missingValue: string[] = [];
            const missingInfo: string[] = [];

            rules.forEach((r: any, i: number) => {
                const label = ruleOptions.find(o => o.value === r.ruleKey)?.label || `Quy tắc ${i + 1}`;

                // BẮT BUỘC: phải chọn ruleKey
                if (!r.ruleKey || r.ruleKey === '') {
                    missingRuleKey.push(`${label}`);
                }

                // BẮT BUỘC: value (trừ BOOLEAN và chỉ khi đã chọn ruleKey)
                if (r.ruleKey && r.ruleType !== 'BOOLEAN') {
                    if (r.value === '' || r.value == null || r.value === undefined) {
                        missingValue.push(`${label} (giá trị)`);
                    }
                }

                // GỢI Ý: mô tả (chỉ khi đã chọn ruleKey)
                if (r.ruleKey && !r.description?.trim()) {
                    missingInfo.push(`${label} (mô tả)`);
                }
            });

            // Ghép các loại warning lại
            const ruleWarnings: string[] = [];
            if (missingRuleKey.length > 0) {
                ruleWarnings.push(`Chưa chọn: ${missingRuleKey.join(', ')}`);
            }
            if (missingValue.length > 0) {
                ruleWarnings.push(`Thiếu giá trị: ${missingValue.join(', ')}`);
            }

            if (ruleWarnings.length > 0) {
                const currentWarning = warnings[4] || '';
                warnings[4] = currentWarning
                    ? `${currentWarning}, ${ruleWarnings.join('; ')}`
                    : ruleWarnings.join('; ');
            }

            if (missingInfo.length > 0 && !warnings[4]) {
                infos[4] = `Gợi ý: ${missingInfo.join(', ')}`;
            }
        }

        setWarningMessages(warnings);
        setInfoMessages(infos);
    }, [
        watch('title'), watch('organizationUnit'), watch('numberOfTeam'), watch('season'),
        watch('publishDate'), watch('registrationOpenDate'), watch('registrationCloseDate'), watch('ongoingStartDate'), watch('endDate'),
        watch('competitionLocation'), watch('description'), watch('bannerUrl'),
        isRegistrationFeeEnabled, watch('registrationFee'),
        prizes, timelines, regulations, rules
    ]);

    // const getFieldsForStep = (step: number): (keyof TournamentFormData)[] => {
    //     switch (step) {
    //         case 1:
    //             const fields: (keyof TournamentFormData)[] = [
    //                 'title', 'organizationUnit', 'numberOfTeam', 'season',
    //                 'publishDate', 'registrationOpenDate', 'registrationCloseDate', 'ongoingStartDate', 'endDate',
    //                 'competitionLocation', 'bannerUrl'
    //             ];
    //             if (isRegistrationFeeEnabled) fields.push('registrationFee');
    //             return fields;
    //         case 2: return ['prizes'];
    //         case 3: return ['timelines'];
    //         case 4: return ['regulations', 'rules'];
    //         default: return [];
    //     }
    // };

    const goToStep = async (step: number) => {
        if (step === 5) {
            const data = watch();

            if (!data.title?.trim() || !data.organizationUnit?.trim() || !data.numberOfTeam || !data.season ||
                !data.publishDate || !data.registrationOpenDate || !data.registrationCloseDate || !data.ongoingStartDate || !data.endDate) {
                toast.error('Thiếu thông tin ở Bước 1: Vui lòng điền đầy đủ.', { position: 'top-right', autoClose: 4000 });
                return;
            }
            if (data.numberOfTeam < 3 || data.numberOfTeam > 64){
                toast.error('Số đội tham gia không đạt yêu cầu.', { position: 'top-right', autoClose: 4000 });
                return;
            }
            if (isRegistrationFeeEnabled && (!data.registrationFee || data.registrationFee <= 0)) {
                toast.error('Thiếu phí tham gia ở Bước 1.', { position: 'top-right', autoClose: 4000 });
                return;
            }

            if (!data.competitionLocation?.trim()) {
                toast.error('Vui lòng nhập địa điểm thi đấu ở Bước 1.', {
                    position: 'top-right',
                    autoClose: 4000
                });
                return;
            }

            // Thêm vào phần validation trong hàm goToStep (bước 5)

            if (data.prizes && data.prizes.length > 0) {
                for (const [i, prize] of data.prizes.entries()) {
                    // Kiểm tra tên giải thưởng (bắt buộc)
                    if (!prize.prizeName?.trim()) {
                        toast.error(`Vui lòng nhập tên giải thưởng cho hạng ${i + 1}.`, {
                            position: 'top-right',
                            autoClose: 4000
                        });
                        return;
                    }

                    // Kiểm tra số tiền nếu người dùng có nhập
                    if (prize.amount !== null && prize.amount !== undefined) {
                        const amountValue = Number(prize.amount);

                        // Kiểm tra phải là số hợp lệ
                        if (isNaN(amountValue)) {
                            toast.error(`Giải thưởng hạng ${i + 1}: Số tiền phải là số hợp lệ.`, {
                                position: 'top-right',
                                autoClose: 4000
                            });
                            return;
                        }

                        // Kiểm tra số tiền phải >= 2000
                        if (amountValue < 2000) {
                            toast.error(`Giải thưởng hạng ${i + 1}: Số tiền phải lớn hơn hoặc bằng 2,000 VND.`, {
                                position: 'top-right',
                                autoClose: 4000
                            });
                            return;
                        }

                        // Kiểm tra không được bắt đầu bằng số 0 (trừ trường hợp là số 0)
                        const amountString = String(prize.amount).trim();
                        if (amountString.length > 1 && amountString.startsWith('0')) {
                            toast.error(`Giải thưởng hạng ${i + 1}: Số tiền không được bắt đầu bằng số 0.`, {
                                position: 'top-right',
                                autoClose: 4000
                            });
                            return;
                        }
                    }
                }
            }

            if (data.timelines && data.timelines.length > 0) {
                for (const [i, timeline] of data.timelines.entries()) {
                    if (!timeline.title?.trim()) {
                        toast.error(`Lịch trình ${i + 1}: Vui lòng nhập tiêu đề.`, {
                            position: 'top-right',
                            autoClose: 4000
                        });
                        return;
                    }
                    if (!timeline.startDate) {
                        toast.error(`Lịch trình ${i + 1}: Vui lòng chọn ngày bắt đầu.`, {
                            position: 'top-right',
                            autoClose: 4000
                        });
                        return;
                    }
                }
            }

            // Kiểm tra điều lệ (nếu có)
            if (data.regulations && data.regulations.length > 0) {
                for (const [i, reg] of data.regulations.entries()) {
                    if (!reg.ruleTitle?.trim()) {
                        toast.error(`Điều lệ ${i + 1}: Vui lòng nhập tiêu đề.`, {
                            position: 'top-right',
                            autoClose: 4000
                        });
                        return;
                    }
                    if (!reg.ruleContent?.trim()) {
                        toast.error(`Điều lệ ${i + 1}: Vui lòng nhập nội dung.`, {
                            position: 'top-right',
                            autoClose: 4000
                        });
                        return;
                    }
                }
            }

            if (data.rules && data.rules.length > 0) {
                for (const [i, rule] of data.rules.entries()) {
                    const ruleLabel = ruleOptions.find(o => o.value === rule.ruleKey)?.label || `Quy tắc ${i + 1}`;

                    if (!rule.ruleKey) {
                        toast.error(`${ruleLabel}: Vui lòng chọn quy tắc.`, {
                            position: 'top-right',
                            autoClose: 4000
                        });
                        return;
                    }

                    // Bắt buộc value (trừ BOOLEAN)
                    if (rule.ruleType !== 'BOOLEAN') {
                        // Kiểm tra value có rỗng hoặc không hợp lệ
                        if (rule.value === '' || rule.value == null || rule.value === undefined) {
                            toast.error(`${ruleLabel}: Vui lòng nhập số liệu.`, {
                                position: 'top-right',
                                autoClose: 4000
                            });
                            return;
                        }

                        // Kiểm tra thêm cho type NUMBER
                        if (rule.ruleType === 'NUMBER') {
                            const numValue = Number(rule.value);

                            // Kiểm tra phải là số hợp lệ
                            if (isNaN(numValue)) {
                                toast.error(`${ruleLabel}: Số liệu phải là số hợp lệ.`, {
                                    position: 'top-right',
                                    autoClose: 4000
                                });
                                return;
                            }

                            // Kiểm tra theo từng loại quy tắc
                            if (rule.ruleKey === 'min_age' || rule.ruleKey === 'max_age') {
                                if (numValue < 16 || numValue > 99) {
                                    toast.error(`${ruleLabel}: Độ tuổi phải từ 16 đến 99.`, {
                                        position: 'top-right',
                                        autoClose: 4000
                                    });
                                    return;
                                }
                            }

                            if (rule.ruleKey === 'min_team') {
                                if (numValue < 2) {
                                    toast.error(`${ruleLabel}: Số lượng đội tối thiểu phải ít nhất là 2.`, {
                                        position: 'top-right',
                                        autoClose: 4000
                                    });
                                    return;
                                }
                                if (data.numberOfTeam && numValue > data.numberOfTeam) {
                                    toast.error(`${ruleLabel}: Số đội tối thiểu không được lớn hơn tổng số đội (${data.numberOfTeam}).`, {
                                        position: 'top-right',
                                        autoClose: 4000
                                    });
                                    return;
                                }
                            }

                            if (rule.ruleKey === 'refund') {
                                if (numValue < 1 || numValue > 100) {
                                    toast.error(`${ruleLabel}: Phần trăm hoàn tiền phải từ 1 đến 100.`, {
                                        position: 'top-right',
                                        autoClose: 4000
                                    });
                                    return;
                                }
                            }
                        }

                        // Kiểm tra cho type ENUM
                        if (rule.ruleType === 'ENUM' && !rule.value) {
                            toast.error(`${ruleLabel}: Vui lòng chọn giá trị.`, {
                                position: 'top-right',
                                autoClose: 4000
                            });
                            return;
                        }
                    }
                }
            }
        }

        else if (step === 3) {
            const registrationOpenDate = watch('registrationOpenDate');
            const ongoingStartDate = watch('ongoingStartDate');
            const endDate = watch('endDate');
            if (!registrationOpenDate || !ongoingStartDate || !endDate) {
                toast.warn('Bạn phải điền đầy đủ ngày ở Thông tin cơ bản mới truy cập vào bước 3 được', {
                    position: 'top-right',
                    autoClose: 3000,
                    onClose: () => {
                        setCurrentStep(1);
                        setVisitedSteps(prev => new Set([...prev, 1]));
                    },
                });
                return;
            }
        }

        setCurrentStep(step);
        setVisitedSteps(prev => new Set([...prev, step]));
    };



    const finalSubmit = async (data: TournamentFormData) => {
        setIsSubmitting(true);
        try {
            await onSubmit(data);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <form onSubmit={handleSubmit(finalSubmit)} className="min-h-screen">
            <div className=" mx-auto p-4 md:p-6 lg:p-8">
                <div className="mb-6">
                    <h2 className="text-xl md:text-2xl font-bold text-brand-text-main flex items-center gap-2">
                        <FaTrophy className="text-brand-accent" />
                        Tạo Giải Đấu Mới
                    </h2>
                    <p className="text-sm text-brand-text-muted mt-1">Điền thông tin để tạo giải đấu mới</p>
                </div>

                <ProgressBar
                    currentStep={currentStep}
                    goToStep={goToStep}
                    steps={steps}
                    visitedSteps={visitedSteps}
                    warningMessages={warningMessages}
                    infoMessages={infoMessages}
                />

                <div className="bg-brand-surface rounded-theme border border-theme shadow-theme p-4 md:p-6 lg:p-8 mt-5">
                    {currentStep === 1 && (
                        <Step1BasicInfo
                            register={register}
                            watch={watch}
                            setValue={setValue}
                            clearErrors={clearErrors}
                            trigger={trigger}
                            errors={errors}
                            today={today}
                            isFeeEnabled={isRegistrationFeeEnabled}
                            setIsFeeEnabled={setIsRegistrationFeeEnabled}
                            bannerPreview={bannerPreview}
                            setBannerPreview={setBannerPreview}
                        />
                    )}
                    {currentStep === 2 && (
                        <Step3Prizes
                            prizeFields={prizeFields}
                            appendPrize={appendPrize}
                            removePrize={removePrize}
                            register={register}
                            errors={errors}
                        />
                    )}
                    {currentStep === 3 && (
                        <Step4Timeline
                            timelineFields={timelineFields}
                            appendTimeline={appendTimeline}
                            removeTimeline={removeTimeline}
                            register={register}
                            watch={watch}
                            errors={errors}
                            today={today}
                        />
                    )}
                    {currentStep === 4 && (
                        <Step5RegulationsRules
                            regulationFields={regulationFields}
                            appendRegulation={appendRegulation}
                            removeRegulation={removeRegulation}
                            ruleFields={ruleFields}
                            appendRule={appendRule}
                            removeRule={removeRule}
                            register={register}
                            watch={watch}
                            setValue={setValue}
                            errors={errors}
                            trigger={trigger}
                            clearErrors={clearErrors}
                        />
                    )}
                    {currentStep === 5 && <Step6Summary watch={watch} bannerPreview={bannerPreview} />}

                    {/* Submit Button - Chỉ hiện ở bước cuối (Step 5) */}
                    {currentStep === 5 && (
                        <div className="flex justify-center mt-8">
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="btn-primary-theme px-8 py-4 font-bold rounded-theme shadow-lg flex items-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed transition-all text-lg"
                            >
                                <FaTrophy className="text-xl" />
                                <span>{isSubmitting ? 'Đang tạo...' : 'Tạo Giải Đấu Ngay'}</span>
                            </button>
                        </div>
                    )}
                </div>
            </div>

            <ToastContainer
                position="top-right"
                autoClose={3000}
                hideProgressBar={false}
                newestOnTop
                closeOnClick
                rtl={false}
                pauseOnFocusLoss
                draggable
                pauseOnHover
                theme="light"
                toastClassName="rounded-xl shadow-lg min-w-80"
                style={{ top: '80px', right: '20px' }}
            />
        </form>
    );
};
