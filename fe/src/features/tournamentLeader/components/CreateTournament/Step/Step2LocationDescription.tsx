// src/tournamentLeader/components/tournament/steps/Step2LocationDescription.tsx
import { FaMapMarkerAlt, FaFileAlt } from 'react-icons/fa';
import { BannerUpload } from '../Fields/BannerUpload';
import { validateFormText } from '../tournamentFormValidate';

interface Props {
    register: any;
    watch: any; // ← THÊM DÒNG NÀY
    setValue: any;
    errors: any;
    bannerPreview: string | null;
    setBannerPreview: (url: string | null) => void;
}

export const Step2LocationDescription = ({
                                             register,
                                             //watch,
                                             setValue,
                                             errors,
                                             bannerPreview,
                                             setBannerPreview,
                                         }: Props) => {
    //const bannerUrl = watch('bannerUrl');

    return (
        <div className="space-y-6">
            {/* Địa điểm */}
            <div>
                <label className="flex items-center text-brand-text-main font-semibold mb-3 text-sm">
                    <FaMapMarkerAlt className="mr-2 text-brand-accent" /> Địa Điểm Thi Đấu
                </label>
                <input
                    {...register('competitionLocation', {
                        validate: (v: string | undefined) => validateFormText(v, 'Địa điểm thi đấu'),
                        minLength: { value: 3, message: 'Địa điểm phải có ít nhất 3 ký tự' },
                    })}
                    placeholder="Nhập địa điểm thi đấu..."
                    className={`input-theme w-full ${errors.competitionLocation ? 'border-error-500 focus:border-error-500 focus:ring-error-500/30' : ''}`}
                />
                {errors.competitionLocation && (
                    <p className="mt-2 text-sm text-error-300">{errors.competitionLocation.message}</p>
                )}
            </div>

            {/* Banner */}
            <BannerUpload
                setValue={setValue}
                errors={errors}
                bannerPreview={bannerPreview}
                setBannerPreview={setBannerPreview}
            />

            {/* Mô tả */}
            <div>
                <label className="flex items-center text-brand-text-main font-semibold mb-3 text-sm">
                    <FaFileAlt className="mr-2 text-brand-accent" /> Mô Tả Giải Đấu
                </label>
                <textarea
                    {...register('description')}
                    rows={5}
                    placeholder="Nhập mô tả giải đấu (không bắt buộc)..."
                    className="input-theme w-full resize-none"
                />
            </div>
        </div>
    );
};