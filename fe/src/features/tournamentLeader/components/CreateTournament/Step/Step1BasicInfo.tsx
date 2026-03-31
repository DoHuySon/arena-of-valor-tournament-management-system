// src/tournamentLeader/components/tournament/steps/Step1BasicInfo.tsx
import { useEffect, useState } from 'react';
import { FaTrophy, FaCalendarAlt, FaUsers } from 'react-icons/fa';
import { DateInputWithPicker } from '../Fields/DateInputWithPicker';
import { BannerUpload } from '../Fields/BannerUpload';
import { validateFormText } from '../tournamentFormValidate';
import CreateTournamentService, { SeasonDTO } from '../../../services/createTournamentService'; // ← ĐÃ IMPORT
import type {
    UseFormRegister,
    UseFormWatch,
    UseFormSetValue,
    UseFormClearErrors,
    UseFormTrigger,
    FieldErrors,
} from 'react-hook-form';
import type { TournamentFormData } from '../tournamentFormTypes';

interface Props {
    register: UseFormRegister<TournamentFormData>;
    watch: UseFormWatch<TournamentFormData>;
    setValue: UseFormSetValue<TournamentFormData>;
    clearErrors: UseFormClearErrors<TournamentFormData>;
    trigger: UseFormTrigger<TournamentFormData>;
    errors: FieldErrors<TournamentFormData>;
    today: string;
    isFeeEnabled: boolean;
    setIsFeeEnabled: (enabled: boolean) => void;
    bannerPreview: string | null;
    setBannerPreview: (url: string | null) => void;
}

export const Step1BasicInfo = ({
                                   register,
                                   watch,
                                   setValue,
                                   clearErrors,
                                   trigger,
                                   errors,
                                   today,
                                   isFeeEnabled,
                                   setIsFeeEnabled,
                                   bannerPreview,
                                   setBannerPreview,
                               }: Props) => {
    const publishDate = watch('publishDate');
    const registrationOpenDate = watch('registrationOpenDate');
    const registrationCloseDate = watch('registrationCloseDate');
    const ongoingStartDate = watch('ongoingStartDate');

    const isPublishDateValid = !!publishDate && !errors.publishDate;
    const isRegOpenValid = !!registrationOpenDate && !errors.registrationOpenDate;
    const isRegCloseValid = !!registrationCloseDate && !errors.registrationCloseDate;
    const isOngoingStartValid = !!ongoingStartDate && !errors.ongoingStartDate;

    // === STATE CHO MÙA GIẢI ===
    const [seasons, setSeasons] = useState<SeasonDTO[]>([]);
    const [loadingSeasons, setLoadingSeasons] = useState(true);
    const [seasonError, setSeasonError] = useState<string | null>(null);

    // === GỌI API MÙA GIẢI ===
    useEffect(() => {
        CreateTournamentService.getSeasons()
            .then((data) => {
                // Lọc chỉ các mùa giải có startDate trong năm hiện tại
                const currentYear = new Date().getFullYear();
                const filteredSeasons = data.filter(season => {
                    if (!season.startDate) return false;
                    const seasonYear = new Date(season.startDate).getFullYear();
                    return seasonYear === currentYear;
                });
                setSeasons(filteredSeasons);
                // TỰ ĐỘNG CHỌN MÙA MỚI NHẤT (nếu muốn)
                if (filteredSeasons.length > 0) {
                    const latestSeason = filteredSeasons[0]; // BE đã sort mới nhất lên đầu
                    setValue('season', latestSeason.id.toString());
                    clearErrors('season');
                }
            })
            .catch((err) => {
                setSeasonError(err.message || 'Không tải được mùa giải');
                console.error(err);
            })
            .finally(() => setLoadingSeasons(false));
    }, [setValue, clearErrors]);

    // === TRIGGER VALIDATE KHI CÓ THAY ĐỔI NGÀY ===
    useEffect(() => {
        if (publishDate) trigger('registrationOpenDate');
    }, [publishDate, trigger]);
    useEffect(() => {
        if (registrationOpenDate) trigger('registrationCloseDate');
    }, [registrationOpenDate, trigger]);
    useEffect(() => {
        if (registrationCloseDate) trigger('ongoingStartDate');
    }, [registrationCloseDate, trigger]);
    useEffect(() => {
        if (ongoingStartDate) trigger('endDate');
    }, [ongoingStartDate, trigger]);

    return (
        <div className="space-y-5">
            {/* TÊN GIẢI ĐẤU */}
            <div>
                <label className="flex items-center text-brand-text-main font-semibold mb-3 text-sm">
                    <FaTrophy className="mr-2 text-brand-accent" /> Tên Giải Đấu <span className="text-error-500 ml-1">*</span>
                </label>
                <input
                    {...register('title', {
                        validate: v => validateFormText(v, 'Tên giải đấu'),
                        minLength: { value: 3, message: 'Tên phải có ít nhất 3 ký tự' },
                    })}
                    placeholder="Nhập tên giải đấu..."
                    className={`input-theme w-full ${errors.title ? 'border-error-500 focus:border-error-500 focus:ring-error-500/30' : ''}`}
                />
                {errors.title && (
                    <p className="mt-2 text-sm text-error-300 font-medium bg-error-500/10 px-3 py-2 rounded-theme border border-error-500/30">
                        {errors.title.message}
                    </p>
                )}
            </div>

            {/* DÒNG 1: Ngày công bố + Thời gian mở đăng ký */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <DateInputWithPicker
                    label="Ngày Công Bố *"
                    icon={<FaCalendarAlt className="mr-2 text-brand-accent" />}
                    register={register('publishDate', {
                        required: 'Vui lòng chọn ngày công bố',
                        validate: (v) => {
                            if (!v) return 'Vui lòng chọn ngày công bố';
                            const selected = new Date(v);
                            const todayDate = new Date();
                            todayDate.setHours(0, 0, 0, 0);
                            if (selected < todayDate) return 'Không chọn ngày quá khứ';
                            return true;
                        },
                    })}
                    errors={errors.publishDate}
                    min={today}
                />

                <DateInputWithPicker
                    label="Ngày Mở Đăng Ký *"
                    icon={<FaCalendarAlt className="mr-2 text-brand-accent" />}
                    register={register('registrationOpenDate', {
                        // required: isPublishDateValid ? 'Vui lòng chọn ngày mở đăng ký' : false,
                        validate: (v) => {
                            if (!isPublishDateValid) return true;
                            // if (!v) return 'Vui lòng chọn ngày mở đăng ký';
                            if (new Date(v) <= new Date(publishDate))
                                return 'Phải sau ngày công bố';
                            return true;
                        },
                    })}
                    errors={isPublishDateValid ? errors.registrationOpenDate : null}
                    min={publishDate || today}
                    disabled={!isPublishDateValid}
                    placeholder={!isPublishDateValid ? 'Chọn ngày công bố trước' : 'Chọn ngày mở đăng ký...'}
                />
            </div>

            {/* DÒNG 2: Thời gian đóng đăng ký + Ngày bắt đầu thi đấu */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <DateInputWithPicker
                    label="Ngày Đóng Đăng Ký *"
                    icon={<FaCalendarAlt className="mr-2 text-brand-accent" />}
                    register={register('registrationCloseDate', {
                        // required: isRegOpenValid ? 'Vui lòng chọn ngày đóng đăng ký' : false,
                        validate: (v) => {
                            if (!isRegOpenValid) return true;
                            // if (!v) return 'Vui lòng chọn ngày đóng đăng ký';
                            if (new Date(v) <= new Date(registrationOpenDate))
                                return 'Phải sau ngày mở đăng ký';
                            return true;
                        },
                    })}
                    errors={isRegOpenValid ? errors.registrationCloseDate : null}
                    min={registrationOpenDate || today}
                    disabled={!isRegOpenValid}
                    placeholder={!isRegOpenValid ? 'Chọn ngày mở đăng ký trước' : 'Chọn ngày đóng đăng ký...'}
                />

                <DateInputWithPicker
                    label="Ngày Bắt Đầu Thi Đấu *"
                    icon={<FaCalendarAlt className="mr-2 text-brand-accent" />}
                    register={register('ongoingStartDate', {
                        // required: isRegCloseValid ? 'Vui lòng chọn ngày bắt đầu thi đấu' : false,
                        validate: (v) => {
                            if (!isRegCloseValid) return true;
                            // if (!v) return 'Vui lòng chọn ngày bắt đầu thi đấu';
                            if (new Date(v) <= new Date(registrationCloseDate))
                                return 'Phải sau thời gian đóng đăng ký';
                            return true;
                        },
                    })}
                    errors={isRegCloseValid ? errors.ongoingStartDate : null}
                    min={registrationCloseDate || today}
                    disabled={!isRegCloseValid}
                    placeholder={!isRegCloseValid ? 'Chọn thời gian đóng đăng ký trước' : 'Chọn ngày bắt đầu thi đấu...'}
                />
            </div>

            {/* DÒNG 3: Ngày kết thúc (1 cột) */}
            <DateInputWithPicker
                label="Ngày Kết Thúc Giải Đấu *"
                icon={<FaCalendarAlt className="mr-2 text-brand-accent" />}
                register={register('endDate', {
                    // required: isOngoingStartValid ? 'Vui lòng chọn ngày kết thúc giải đấu' : false,
                    validate: (v) => {
                        if (!isOngoingStartValid) return true;
                        // if (!v) return 'Vui lòng chọn ngày kết thúc giải đấu';
                        if (new Date(v) <= new Date(ongoingStartDate))
                            return 'Phải sau ngày bắt đầu thi đấu';
                        return true;
                    },
                })}
                errors={isOngoingStartValid ? errors.endDate : null}
                min={ongoingStartDate || today}
                disabled={!isOngoingStartValid}
                placeholder={!isOngoingStartValid ? 'Chọn ngày bắt đầu thi đấu trước' : 'Chọn ngày kết thúc...'}
            />

            {/* ĐƠN VỊ, SỐ ĐỘI */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                    <label className="flex items-center text-brand-text-main font-semibold mb-3 text-sm">
                        <FaUsers className="mr-2 text-brand-accent" /> Đơn Vị Tổ Chức <span className="text-error-500 ml-1">*</span>
                    </label>
                    <input
                        {...register('organizationUnit', {
                            validate: v => validateFormText(v, 'Đơn vị tổ chức'),
                            minLength: { value: 3, message: 'Đơn vị tổ chức phải có ít nhất 3 ký tự' },
                        })}
                        placeholder="Nhập tên đơn vị tổ chức..."
                        className={`input-theme w-full ${errors.organizationUnit ? 'border-error-500 focus:border-error-500 focus:ring-error-500/30' : ''}`}
                    />
                    {errors.organizationUnit && (
                        <p className="mt-2 text-sm text-error-300">{errors.organizationUnit.message}</p>
                    )}
                </div>

                <div>
                    <label className="flex items-center text-brand-text-main font-semibold mb-3 text-sm">
                        <FaUsers className="mr-2 text-brand-accent" /> Số Đội <span className="text-error-500 ml-1">*</span>
                    </label>
                    <input
                        type="number"
                        min="3"
                        {...register('numberOfTeam', {
                            required: 'Vui lòng nhập số đội',
                            valueAsNumber: true,
                            min: { value: 3, message: 'Số đội phải lớn hơn 2' },
                            validate: (value) => {
                                if (!value || value < 3) return 'Số đội phải lớn hơn 2';
                                if (!value || value > 64) return 'Số đội tối đa là 64';
                                if (!Number.isInteger(value)) return 'Số đội phải là số nguyên';
                                return true;
                            },
                        })}
                        placeholder="Ưu tiên số đội 4, 8, 16, 32 đội"
                        className={`input-theme w-full ${errors.numberOfTeam ? 'border-error-500 focus:border-error-500 focus:ring-error-500/30' : ''}`}
                    />
                    {errors.numberOfTeam && (
                        <p className="mt-2 text-sm text-error-300 font-medium bg-error-500/10 px-3 py-2 rounded-theme border border-error-500/30">
                            {errors.numberOfTeam.message}
                        </p>
                    )}
                </div>
            </div>

            {/* MÙA GIẢI – ĐÃ ĐỘNG HOÀN TOÀN */}
            <div>
                <label className="flex items-center text-brand-text-main font-semibold mb-3 text-sm">
                    <FaCalendarAlt className="mr-2 text-brand-accent" /> Mùa Giải <span className="text-error-500 ml-1">*</span>
                </label>
                <select
                    {...register('season', { required: 'Vui lòng chọn mùa giải' })}
                    disabled={loadingSeasons}
                    className={`input-theme w-full ${errors.season ? 'border-error-500 focus:border-error-500 focus:ring-error-500/30' : ''} ${loadingSeasons ? 'opacity-70' : ''}`}
                >
                    <option value="" disabled>
                        {loadingSeasons ? 'Đang tải mùa giải...' : 'Chọn mùa giải'}
                    </option>
                    {seasons.map((season) => (
                        <option key={season.id} value={season.id}>
                            {season.name}
                        </option>
                    ))}
                </select>

                {/* LỖI TỪ FORM */}
                {errors.season && (
                    <p className="mt-2 text-sm text-error-300 font-medium bg-error-500/10 px-3 py-2 rounded-theme border border-error-500/30">
                        {errors.season.message}
                    </p>
                )}

                {/* LỖI TỪ API */}
                {seasonError && (
                    <p className="mt-2 text-sm text-error-300 font-medium bg-error-500/10 px-3 py-2 rounded-theme border border-error-500/30">
                        {seasonError}
                    </p>
                )}
            </div>

            {/* ĐỊA ĐIỂM & PHÍ - DÒNG 1 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* ĐỊA ĐIỂM THI ĐẤU */}
                <div>
                    <label className="flex items-center text-brand-text-main font-semibold mb-3 text-sm">
                        <FaCalendarAlt className="mr-2 text-brand-accent" /> Địa Điểm Thi Đấu <span className="text-error-500 ml-1">*</span>
                    </label>
                    <input
                        {...register('competitionLocation', {
                            validate: v => validateFormText(v, 'Địa điểm thi đấu'),
                            minLength: { value: 3, message: 'Địa điểm phải có ít nhất 3 ký tự' },
                        })}
                        placeholder="Nhập địa điểm thi đấu..."
                        className={`input-theme w-full ${errors.competitionLocation ? 'border-error-500 focus:border-error-500 focus:ring-error-500/30' : ''}`}
                    />
                    {errors.competitionLocation && (
                        <p className="mt-2 text-sm text-error-300">{errors.competitionLocation.message}</p>
                    )}
                </div>

                {/* PHÍ THAM GIA */}
                <div>
                    <label className="flex items-center text-brand-text-main font-semibold mb-3 text-sm">
                        <FaUsers className="mr-2 text-brand-accent" /> Phí Tham Gia
                    </label>
                    <div className="relative">
                        <div className={`flex items-center gap-2 px-4 py-3 bg-brand-surface border rounded-theme transition-all ${
                            errors.registrationFee ? 'border-error-500' : 'border-theme'
                        }`}>
                            <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                                <input
                                    type="checkbox"
                                    checked={isFeeEnabled}
                                    onChange={(e) => {
                                        const checked = e.target.checked;
                                        setIsFeeEnabled(checked);
                                        setValue('isRegistrationFeeEnabled', checked);
                                        if (!checked) {
                                            setValue('registrationFee', undefined);
                                            clearErrors('registrationFee');
                                        } else {
                                            setValue('registrationFee', undefined);
                                            trigger('registrationFee');
                                        }
                                    }}
                                    className="sr-only peer"
                                />
                                <div className="w-11 h-6 bg-brand-surface-secondary peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-brand-accent/30 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-brand-surface after:border-theme after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-accent"></div>
                            </label>
                            {isFeeEnabled ? (
                                <input
                                    type="text"
                                    inputMode="numeric"
                                    {...register('registrationFee', {
                                        validate: (v: any): true | string => {
                                            if (!isFeeEnabled) return true;
                                            if (!v || v.toString().trim() === '') return 'Vui lòng nhập phí';
                                            const num = Number(v.toString().replace(/[^0-9]/g, ''));
                                            if (isNaN(num) || num < 0) return 'Phí phải là số không âm';
                                            return true;
                                        },
                                        onChange: (e) => {
                                            const value = e.target.value.replace(/[^0-9]/g, '');
                                            setValue('registrationFee', value ? Number(value) : undefined);
                                        }
                                    })}
                                    placeholder="Nhập phí tham gia (VNĐ)..."
                                    className="flex-1 bg-transparent border-none outline-none text-brand-text-main placeholder-brand-text-muted"
                                    style={{ MozAppearance: 'textfield' }}
                                />
                            ) : (
                                <span className="text-brand-text-muted text-sm">Miễn phí</span>
                            )}
                        </div>
                        {errors.registrationFee && (
                            <p className="mt-2 text-sm text-error-300">{errors.registrationFee.message}</p>
                        )}
                    </div>
                </div>
            </div>

            {/* BANNER UPLOAD */}
            <BannerUpload
                setValue={setValue}
                errors={errors}
                bannerPreview={bannerPreview}
                setBannerPreview={setBannerPreview}
            />

            {/* MÔ TẢ */}
            <div>
                <label className="flex items-center text-brand-text-main font-semibold mb-3 text-sm">
                    <FaCalendarAlt className="mr-2 text-brand-accent" /> Mô Tả Giải Đấu
                </label>
                <textarea
                    {...register('description')}
                    rows={4}
                    placeholder="Nhập mô tả giải đấu (không bắt buộc)..."
                    className="input-theme w-full resize-none"
                />
            </div>
        </div>
    );
};