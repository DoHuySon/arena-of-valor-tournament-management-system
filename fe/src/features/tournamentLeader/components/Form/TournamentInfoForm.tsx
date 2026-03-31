import React, { useRef, useState, useEffect } from "react";
import { Tournament, Season } from "../../types";
import { validateTournamentData } from "../../utils/tournamentUtils";
import { formatDateForInput } from "../../utils/dateUtils";
import RichTextEditor from "../Common/RichTextEditor";

interface TournamentInfoFormProps {
    formData: Tournament;
    seasons: Season[];
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
    onFileSelect: (file: File) => void;
    onRemoveBanner: () => void;
    showNewSeasonOption?: boolean;
    onNewSeasonClick?: () => void;
    hideStatus?: boolean;
}

const TournamentInfoForm: React.FC<TournamentInfoFormProps> = ({
    formData,
    seasons,
    onChange,
    onFileSelect,
    onRemoveBanner,
    showNewSeasonOption = false,
    onNewSeasonClick,
    hideStatus = false
}) => {
    const endDateRef = useRef<HTMLInputElement>(null);
    const publishDateRef = useRef<HTMLInputElement>(null);
    const registrationOpenDateRef = useRef<HTMLInputElement>(null);
    const registrationCloseDateRef = useRef<HTMLInputElement>(null);
    const ongoingStartDateRef = useRef<HTMLInputElement>(null);

    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

    // Real-time validation
    useEffect(() => {
        const errors = validateTournamentData({
            title: formData.title,
            organizationUnit: formData.organizationUnit,
            competitionLocation: formData.competitionLocation,
            ongoingStartDate: formData.ongoingStartDate,
            endDate: formData.endDate,
            publishDate: formData.publishDate,
            registrationOpenDate: formData.registrationOpenDate,
            registrationCloseDate: formData.registrationCloseDate,
            registrationFee: formData.registrationFee,
            numberOfTeam: formData.numberOfTeam
        });

        const errorMap: Record<string, string> = {};
        errors.forEach((error) => {
            if (!errorMap[error.field]) {
                errorMap[error.field] = error.message;
            }
        });
        setFieldErrors(errorMap);
    }, [formData]);

    const handleUploadClick = () => {
        const input = document.createElement("input");
        input.type = "file";
        input.accept = "image/*";
        input.onchange = (e) => {
            const file = (e.target as HTMLInputElement).files?.[0];
            if (file) {
                if (file.size > 5 * 1024 * 1024) {
                    alert("Kích thước file không được vượt quá 5MB");
                    return;
                }
                if (!file.type.startsWith("image/")) {
                    alert("File phải là hình ảnh");
                    return;
                }
                onFileSelect(file);
            }
        };
        input.click();
    };

    const getBannerPreview = () => {
        if (formData.bannerFile) {
            return URL.createObjectURL(formData.bannerFile);
        }
        return formData.bannerUrl;
    };

    // Check what fields can be edited based on tournament status
    const isRegistrationOpen = formData.status === 'REGISTRATION_OPEN';
    const isRegistrationClose = formData.status === 'REGISTRATION_CLOSE';
    const isOngoing = formData.status === 'ONGOING';
    const isRestrictedStatus = isRegistrationOpen || isRegistrationClose || isOngoing;

    // Determine which fields are editable
    const canEditBasicInfo = !isRestrictedStatus;
    const canEditPublishDate = !isRestrictedStatus;
    const canEditRegOpenDate = !isRestrictedStatus;
    const canEditRegCloseDate = !isRestrictedStatus && !isOngoing;
    const canEditStartDate = !isOngoing;
    
    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                    <label className="block text-base font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        Tên giải đấu <span className="text-red-500">*</span>
                    </label>
                    <input
                        type="text"
                        name="title"
                        value={formData.title}
                        onChange={onChange}
                        required
                        disabled={!canEditBasicInfo}
                        className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary/20 dark:bg-gray-700 dark:text-white ${
                            fieldErrors.title ? 'border-red-500' : ''
                        } ${!canEditBasicInfo ? 'bg-gray-100 dark:bg-gray-800 cursor-not-allowed' : ''}`}
                    />
                    {fieldErrors.title && (
                        <p className="text-red-500 text-sm mt-1">{fieldErrors.title}</p>
                    )}
                </div>

                <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        Đơn vị tổ chức
                    </label>
                    <input
                        type="text"
                        name="organizationUnit"
                        value={formData.organizationUnit || ""}
                        onChange={onChange}
                        disabled={!canEditBasicInfo}
                        className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary/20 dark:bg-gray-700 dark:text-white ${
                            fieldErrors.organizationUnit ? 'border-red-500' : ''
                        } ${!canEditBasicInfo ? 'bg-gray-100 dark:bg-gray-800 cursor-not-allowed' : ''}`}
                    />
                    {fieldErrors.organizationUnit && (
                        <p className="text-red-500 text-sm mt-1">{fieldErrors.organizationUnit}</p>
                    )}
                </div>

                <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        Ngày công bố
                    </label>
                    <div className="relative">
                        <input
                            ref={publishDateRef}
                            type="date"
                            name="publishDate"
                            value={formatDateForInput(formData.publishDate)}
                            onChange={onChange}
                            disabled={!canEditPublishDate}
                            style={{ colorScheme: 'light' }}
                            className={`w-full px-4 py-2 pr-10 border rounded-lg focus:ring-2 focus:ring-primary/20 dark:bg-gray-700 dark:text-white [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0 ${!canEditPublishDate ? 'bg-gray-100 dark:bg-gray-800 cursor-not-allowed' : ''}`}
                        />
                        <svg
                            onClick={() => publishDateRef.current?.showPicker()}
                            className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 cursor-pointer hover:text-gray-600 dark:hover:text-gray-300"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        Ngày mở đăng ký
                    </label>
                    <div className="relative">
                        <input
                            ref={registrationOpenDateRef}
                            type="date"
                            name="registrationOpenDate"
                            value={formatDateForInput(formData.registrationOpenDate)}
                            onChange={onChange}
                            disabled={!canEditRegOpenDate}
                            min={formatDateForInput(formData.publishDate) || new Date().toISOString().split('T')[0]}
                            max={formatDateForInput(formData.endDate)}
                            style={{ colorScheme: 'light' }}
                            className={`w-full px-4 py-2 pr-10 border rounded-lg focus:ring-2 focus:ring-primary/20 dark:bg-gray-700 dark:text-white [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0 ${!canEditRegOpenDate ? 'bg-gray-100 dark:bg-gray-800 cursor-not-allowed' : ''}`}
                        />
                        <svg
                            onClick={() => registrationOpenDateRef.current?.showPicker()}
                            className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 cursor-pointer hover:text-gray-600 dark:hover:text-gray-300"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                    </div>
                    {fieldErrors.registrationOpenDate && (
                        <p className="text-red-500 text-sm mt-1">{fieldErrors.registrationOpenDate}</p>
                    )}
                </div>

                <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        Ngày đóng đăng ký
                    </label>
                    <div className="relative">
                        <input
                            ref={registrationCloseDateRef}
                            type="date"
                            name="registrationCloseDate"
                            value={formatDateForInput(formData.registrationCloseDate)}
                            onChange={onChange}
                            disabled={!canEditRegCloseDate}
                            min={formatDateForInput(formData.registrationOpenDate) || new Date().toISOString().split('T')[0]}
                            max={formatDateForInput(formData.endDate)}
                            style={{ colorScheme: 'light' }}
                            className={`w-full px-4 py-2 pr-10 border rounded-lg focus:ring-2 focus:ring-primary/20 dark:bg-gray-700 dark:text-white [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0 ${!canEditRegCloseDate ? 'bg-gray-100 dark:bg-gray-800 cursor-not-allowed' : ''}`}
                        />
                        <svg
                            onClick={() => registrationCloseDateRef.current?.showPicker()}
                            className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 cursor-pointer hover:text-gray-600 dark:hover:text-gray-300"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                    </div>
                    {fieldErrors.registrationCloseDate && (
                        <p className="text-red-500 text-sm mt-1">{fieldErrors.registrationCloseDate}</p>
                    )}
                </div>

                <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        Ngày bắt đầu thi đấu <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                        <input
                            ref={ongoingStartDateRef}
                            type="date"
                            name="ongoingStartDate"
                            value={formatDateForInput(formData.ongoingStartDate)}
                            onChange={onChange}
                            required
                            disabled={!canEditStartDate}
                            min={new Date().toISOString().split('T')[0]}
                            style={{ colorScheme: 'light' }}
                            className={`w-full px-4 py-2 pr-10 border rounded-lg focus:ring-2 focus:ring-primary/20 dark:bg-gray-700 dark:text-white [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0 ${!canEditStartDate ? 'bg-gray-100 dark:bg-gray-800 cursor-not-allowed' : ''}`}
                        />
                        <svg
                            onClick={() => ongoingStartDateRef.current?.showPicker()}
                            className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 cursor-pointer hover:text-gray-600 dark:hover:text-gray-300"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        Ngày kết thúc <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                        <input
                            ref={endDateRef}
                            type="date"
                            name="endDate"
                            value={formatDateForInput(formData.endDate)}
                            onChange={onChange}
                            min={new Date().toISOString().split('T')[0]}
                            required
                            style={{ colorScheme: 'light' }}
                            className="w-full px-4 py-2 pr-10 border rounded-lg focus:ring-2 focus:ring-primary/20 dark:bg-gray-700 dark:text-white [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0"
                        />
                        <svg
                            onClick={() => endDateRef.current?.showPicker()}
                            className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 cursor-pointer hover:text-gray-600 dark:hover:text-gray-300"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                    </div>
                    {fieldErrors.dates && (
                        <p className="text-red-500 text-sm mt-1">{fieldErrors.dates}</p>
                    )}
                </div>

                {!hideStatus && (
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                            Trạng thái <span className="text-red-500">*</span>
                        </label>
                        <select
                            name="status"
                            value={formData.status}
                            onChange={onChange}
                            required
                            disabled={!canEditBasicInfo}
                            className={`w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:text-white ${!canEditBasicInfo ? 'bg-gray-100 dark:bg-gray-800 cursor-not-allowed' : ''}`}
                        >
                            <option value="PLANNING">Lên lịch</option>
                            <option value="UPCOMING">Sắp mở đăng ký</option>
                            <option value="REGISTRATION_OPEN">Đang mở đăng ký</option>
                            <option value="REGISTRATION_CLOSE">Đóng đăng ký</option>
                            <option value="ONGOING">Đang thi đấu</option>
                            <option value="FINISHED">Kết thúc</option>
                            <option value="CANCELLED">Đã hủy</option>
                        </select>
                    </div>
                )}

                <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        Mùa giải <span className="text-red-500">*</span>
                    </label>
                    <select
                        name="seasonId"
                        value={formData.seasonId || ""}
                        onChange={(e) => {
                            if (e.target.value === "new" && onNewSeasonClick) {
                                onNewSeasonClick();
                            } else {
                                onChange(e);
                            }
                        }}
                        required
                        disabled={!canEditBasicInfo}
                        className={`w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:text-white ${!canEditBasicInfo ? 'bg-gray-100 dark:bg-gray-800 cursor-not-allowed' : ''}`}
                    >
                        <option value="">-- Chọn mùa giải --</option>
                        {seasons.map((season) => (
                            <option key={season.id} value={season.id}>
                                {season.name}
                            </option>
                        ))}
                        {showNewSeasonOption && (
                            <option value="new">➕ Tạo mùa giải mới</option>
                        )}
                    </select>
                </div>

                <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        Số đội tham gia
                    </label>
                    <input
                        type="number"
                        name="numberOfTeam"
                        value={formData.numberOfTeam || ""}
                        onChange={onChange}
                        min="2"
                        disabled={!canEditBasicInfo}
                        className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary/20 dark:bg-gray-700 dark:text-white [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${
                            fieldErrors.numberOfTeam ? 'border-red-500' : ''
                        } ${!canEditBasicInfo ? 'bg-gray-100 dark:bg-gray-800 cursor-not-allowed' : ''}`}
                    />
                    {fieldErrors.numberOfTeam && (
                        <p className="text-red-500 text-sm mt-1">{fieldErrors.numberOfTeam}</p>
                    )}
                </div>

                <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        Địa điểm thi đấu
                    </label>
                    <input
                        type="text"
                        name="competitionLocation"
                        value={formData.competitionLocation || ""}
                        onChange={onChange}
                        disabled={!canEditBasicInfo}
                        className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary/20 dark:bg-gray-700 dark:text-white ${
                            fieldErrors.competitionLocation ? 'border-red-500' : ''
                        } ${!canEditBasicInfo ? 'bg-gray-100 dark:bg-gray-800 cursor-not-allowed' : ''}`}
                    />
                    {fieldErrors.competitionLocation && (
                        <p className="text-red-500 text-sm mt-1">{fieldErrors.competitionLocation}</p>
                    )}
                </div>

                <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        Lệ phí đăng ký (VNĐ)
                        {formData.status === 'REGISTRATION_OPEN' && (
                            <span className="text-xs text-gray-500 ml-2">(Không thể sửa khi đã mở đăng ký)</span>
                        )}
                        {formData.status === 'REGISTRATION_CLOSE' && (
                            <span className="text-xs text-gray-500 ml-2">(Không thể sửa khi đã đóng đăng ký)</span>
                        )}
                        {formData.status === 'ONGOING' && (
                            <span className="text-xs text-gray-500 ml-2">(Không thể sửa khi đang thi đấu)</span>
                        )}
                    </label>
                    <input
                        type="number"
                        name="registrationFee"
                        value={formData.registrationFee || ""}
                        onChange={onChange}
                        min="0"
                        placeholder="Nhập lệ phí đăng ký"
                        disabled={formData.status === 'REGISTRATION_OPEN' || formData.status === 'REGISTRATION_CLOSE' || formData.status === 'ONGOING'}
                        className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary/20 dark:bg-gray-700 dark:text-white [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${
                            fieldErrors.registrationFee ? 'border-red-500' : ''
                        } ${
                            (formData.status === 'REGISTRATION_OPEN' || formData.status === 'REGISTRATION_CLOSE' || formData.status === 'ONGOING') 
                                ? 'bg-gray-200 dark:bg-gray-600 cursor-not-allowed opacity-60' 
                                : ''
                        }`}
                    />
                    {fieldErrors.registrationFee && (
                        <p className="text-red-500 text-sm mt-1">{fieldErrors.registrationFee}</p>
                    )}
                </div>
            </div>

            <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Mô tả
                </label>
                <RichTextEditor
                    value={formData.description || ""}
                    onChange={(value) => {
                        const syntheticEvent = {
                            target: {
                                name: 'description',
                                value: value
                            }
                        } as React.ChangeEvent<HTMLInputElement>;
                        onChange(syntheticEvent);
                    }}
                    placeholder="Nhập mô tả giải đấu với định dạng..."
                    maxLength={1000}
                    height="250px"
                    disabled={!canEditBasicInfo}
                />
            </div>

            {/* Banner Upload */}
            <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Banner
                </label>
                <div className="mt-1 flex flex-col items-center space-y-4">
                    {getBannerPreview() ? (
                        <div className="relative w-full">
                            <img
                                src={getBannerPreview()}
                                alt="Banner preview"
                                className="w-full h-64 object-cover rounded-lg"
                            />
                            {canEditBasicInfo && (
                                <div className="absolute top-2 right-2 flex gap-2">
                                    <button
                                        type="button"
                                        onClick={handleUploadClick}
                                        className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700"
                                    >
                                        Thay đổi
                                    </button>
                                    <button
                                        type="button"
                                        onClick={onRemoveBanner}
                                        className="px-3 py-1.5 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700"
                                    >
                                        Xóa
                                    </button>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div
                            onClick={canEditBasicInfo ? handleUploadClick : undefined}
                            className={`w-full h-64 border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center transition-colors ${
                                canEditBasicInfo ? 'cursor-pointer hover:border-blue-500' : 'cursor-not-allowed bg-gray-100 dark:bg-gray-800'
                            }`}
                        >
                            <svg
                                className="w-12 h-12 text-gray-400"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="2"
                                    d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                                />
                            </svg>
                            <p className="mt-2 text-sm text-gray-500">
                                Click để tải lên banner
                            </p>
                            <p className="mt-1 text-xs text-gray-400">
                                PNG, JPG (max 5MB)
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default TournamentInfoForm;
