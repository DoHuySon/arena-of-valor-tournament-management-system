import { useState, useEffect, useMemo } from 'react';
import { FaPlus, FaEdit, FaTrash, FaTrophy, FaCalendarAlt, FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import seasonAPI, { Season, SeasonFormData } from '../../../api/seasonAPI';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const ITEMS_PER_PAGE = 8; // 4 cards per row, 2 rows

export const SeasonManagement = () => {
    const [seasons, setSeasons] = useState<Season[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editingSeason, setEditingSeason] = useState<Season | null>(null);
    const [formData, setFormData] = useState<SeasonFormData>({
        name: '',
        startDate: '',
        endDate: '',
    });
    const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
    const [selectedYear, setSelectedYear] = useState<string>('');
    const [currentPage, setCurrentPage] = useState(1);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [deleteTournamentCount, setDeleteTournamentCount] = useState<number>(0);
    const [deleteError, setDeleteError] = useState<string>('');
    const [endDateError, setEndDateError] = useState<string>('');
    const [isValidatingEndDate, setIsValidatingEndDate] = useState(false);

    useEffect(() => {
        fetchSeasons();
    }, []);

    useEffect(() => {
        // Set default year to current year when seasons are loaded
        if (seasons.length > 0 && !selectedYear) {
            const currentYear = new Date().getFullYear().toString();
            setSelectedYear(currentYear);
        }
    }, [seasons, selectedYear]);

    // Check if season can be deleted when delete modal opens
    useEffect(() => {
        const checkDeleteValidation = async () => {
            if (deleteConfirm !== null) {
                setDeleteError('');
                setDeleteTournamentCount(0);

                try {
                    const result = await seasonAPI.checkCanDelete(deleteConfirm);
                    setDeleteTournamentCount(result.tournamentCount);

                    if (!result.canDelete && result.message) {
                        setDeleteError(result.message);
                    }
                } catch (error: any) {
                    console.error('Error checking delete validation:', error);
                    // Fallback to checking tournamentCount from season data
                    const season = seasons.find(s => s.id === deleteConfirm);
                    const count = season?.tournamentCount || 0;
                    setDeleteTournamentCount(count);

                    if (count > 0) {
                        setDeleteError(`Không thể xóa mùa giải '${season?.name}' vì có ${count} giải đấu đang sử dụng`);
                    }
                }
            }
        };

        checkDeleteValidation();
    }, [deleteConfirm, seasons]);

    const fetchSeasons = async () => {
        try {
            setLoading(true);
            const data = await seasonAPI.getAllSeasons();
            setSeasons(data);
        } catch (error: any) {
            toast.error('Không thể tải danh sách mùa giải');
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    // Extract unique years from seasons' startDate
    const availableYears = useMemo(() => {
        const years = seasons.map(season => {
            const startDate = new Date(season.startDate);
            return startDate.getFullYear();
        });
        const uniqueYears = Array.from(new Set(years)).sort((a, b) => b - a); // Sort descending
        return uniqueYears;
    }, [seasons]);

    // Filter seasons by selected year
    const filteredSeasons = useMemo(() => {
        if (!selectedYear) return seasons;
        return seasons.filter(season => {
            const startDate = new Date(season.startDate);
            return startDate.getFullYear().toString() === selectedYear;
        });
    }, [seasons, selectedYear]);

    // Pagination
    const totalPages = Math.ceil(filteredSeasons.length / ITEMS_PER_PAGE);
    const paginatedSeasons = useMemo(() => {
        const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
        return filteredSeasons.slice(startIndex, startIndex + ITEMS_PER_PAGE);
    }, [filteredSeasons, currentPage]);

    // Reset to page 1 when filter changes
    useEffect(() => {
        setCurrentPage(1);
    }, [selectedYear]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Validation
        if (!formData.name.trim()) {
            toast.error('Vui lòng nhập tên mùa giải');
            return;
        }

        // Check duplicate name
        const isDuplicate = seasons.some(season =>
            season.name.toLowerCase().trim() === formData.name.toLowerCase().trim() &&
            season.id !== editingSeason?.id
        );
        if (isDuplicate) {
            toast.error('Tên mùa giải đã tồn tại. Vui lòng chọn tên khác!');
            return;
        }

        if (!formData.startDate) {
            toast.error('Vui lòng chọn ngày bắt đầu');
            return;
        }
        if (!formData.endDate) {
            toast.error('Vui lòng chọn ngày kết thúc');
            return;
        }

        const startDate = new Date(formData.startDate);
        const endDate = new Date(formData.endDate);

        if (endDate <= startDate) {
            toast.error('Ngày kết thúc phải sau ngày bắt đầu ít nhất 1 ngày!');
            return;
        }

        setIsSubmitting(true);
        const isEditing = !!editingSeason;
        try {
            // Convert date to datetime format (add time component)
            const dataToSend = {
                ...formData,
                startDate: `${formData.startDate}T00:00:00`,
                endDate: `${formData.endDate}T23:59:59`,
            };

            if (isEditing) {
                await seasonAPI.updateSeason(editingSeason.id, dataToSend);
            } else {
                await seasonAPI.createSeason(dataToSend);
            }

            handleCloseModal();
            await fetchSeasons();

            setTimeout(() => {
                if (isEditing) {
                    toast.success('Cập nhật mùa giải thành công!');
                } else {
                    toast.success('Thêm mùa giải thành công!');
                }
            }, 150);
        } catch (error: any) {
            handleCloseModal();
            const errorMessage = error.response?.data?.message || error.message || 'Có lỗi xảy ra';
            setTimeout(() => {
                if (errorMessage.includes('Jwt expired') || errorMessage.includes('expired')) {
                    toast.error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
                } else {
                    toast.error(errorMessage);
                }
            }, 150);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async (id: number) => {
        setIsDeleting(true);
        try {
            await seasonAPI.deleteSeason(id);
            setDeleteConfirm(null); // Close modal first
            await fetchSeasons();
            setTimeout(() => {
                toast.success('Xóa mùa giải thành công!', {
                    position: "top-right",
                    autoClose: 3000,
                    hideProgressBar: false,
                    closeOnClick: true,
                    pauseOnHover: true,
                    draggable: true,
                });
            }, 100); // Delay to ensure modal is closed
        } catch (error: any) {
            setDeleteConfirm(null);
            const errorMessage = error.response?.data?.message || error.message || 'Không thể xóa mùa giải';
            setTimeout(() => {
                if (errorMessage.includes('Jwt expired') || errorMessage.includes('expired')) {
                    toast.error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
                } else {
                    toast.error(errorMessage);
                }
            }, 100);
        } finally {
            setIsDeleting(false);
        }
    };

    const handleEdit = (season: Season) => {
        setEditingSeason(season);
        setFormData({
            name: season.name,
            startDate: season.startDate.split('T')[0],
            endDate: season.endDate.split('T')[0],
        });
        setEndDateError(''); // Clear previous errors
        setShowModal(true);
    };

    const validateEndDateForEdit = async (newEndDate: string) => {
        if (!editingSeason || !newEndDate) {
            setEndDateError('');
            return;
        }

        // Basic validation: endDate must be after startDate
        const startDate = new Date(formData.startDate);
        const endDate = new Date(newEndDate);

        if (endDate <= startDate) {
            setEndDateError('Ngày kết thúc phải sau ngày bắt đầu ít nhất 1 ngày!');
            return;
        }

        // Call API to validate against tournament dates and next season
        setIsValidatingEndDate(true);
        try {
            const result = await seasonAPI.validateEndDate(editingSeason.id, newEndDate);
            if (!result.valid && result.message) {
                setEndDateError(result.message);
            } else {
                setEndDateError('');
            }
        } catch (error: any) {
            const errorMessage = error.response?.data?.message || 'Không thể xác thực ngày kết thúc';
            setEndDateError(errorMessage);
        } finally {
            setIsValidatingEndDate(false);
        }
    };

    const handleEndDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newEndDate = e.target.value;
        setFormData({ ...formData, endDate: newEndDate });

        // Debounce validation for better UX
        if (editingSeason) {
            validateEndDateForEdit(newEndDate);
        }
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setEndDateError(''); // Clear validation errors
        setEditingSeason(null);
        setFormData({ name: '', startDate: '', endDate: '' });
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('vi-VN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
        });
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen ">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-accent mx-auto mb-4"></div>
                    <p className="text-brand-text-main text-lg font-semibold">Đang tải...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="pt-0 px-2 pb-2 bg-brand-surface-secondary min-h-screen max-w-full">
            {/* Header */}
            <div className="mb-2">
                <h1 className="text-2xl font-extrabold tracking-tight drop-shadow-sm">
                    <span className="text-brand-accent">QUẢN LÝ</span>{' '}
                    <span className="text-brand-primary">MÙA GIẢI</span>
                </h1>
            </div>

            {/* Main Content */}
            <div className="bg-brand-surface rounded-lg border border-theme shadow-theme p-3">
                {/* Action Bar */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
                    {/* Filter by Year */}
                    {availableYears.length > 0 && (
                        <div className="flex items-center gap-3">
                            <label className="text-sm font-semibold text-brand-text-main whitespace-nowrap">
                                Lọc theo năm:
                            </label>
                            <select
                                value={selectedYear}
                                onChange={(e) => setSelectedYear(e.target.value)}
                                className="input-theme px-4 py-2.5 min-w-[180px]"
                            >
                                <option value="">Tất cả các năm</option>
                                {availableYears.map(year => (
                                    <option key={year} value={year.toString()}>
                                        Năm {year}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}
                    <button
                        onClick={() => setShowModal(true)}
                        className="btn-primary-theme px-5 py-2.5 flex items-center gap-2 font-semibold whitespace-nowrap ml-auto"
                    >
                        <FaPlus /> Thêm Mùa Giải Mới
                    </button>
                </div>

                {/* Seasons Grid - 4 columns */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                    {paginatedSeasons.map((season) => {
                        const isExpired = new Date(season.endDate) < new Date();
                        const isActive = new Date(season.startDate) <= new Date() && new Date(season.endDate) >= new Date();
                        const isUpcoming = new Date(season.startDate) > new Date();

                        return (
                            <div
                                key={season.id}
                                className="bg-brand-surface rounded-theme border border-theme p-5 hover:shadow-lg transition-all hover:border-brand-accent/50 group"
                            >
                                {/* Season Header */}
                                <div className="flex justify-between items-start mb-4">
                                    <div className="flex-1 min-w-0">
                                        <h3 className="text-lg font-bold text-brand-text-main truncate">{season.name}</h3>
                                        {isActive && (
                                            <span className="inline-block mt-1.5 px-2 py-0.5 text-xs font-semibold rounded-theme bg-success-500/20 text-success-300 border border-success-500/40">
                                                Đang diễn ra
                                            </span>
                                        )}
                                        {isExpired && (
                                            <span className="inline-block mt-1.5 px-2 py-0.5 text-xs font-semibold rounded-theme bg-brand-surface-soft text-brand-text-muted border border-theme">
                                                Đã kết thúc
                                            </span>
                                        )}
                                        {isUpcoming && (
                                            <span className="inline-block mt-1.5 px-2 py-0.5 text-xs font-semibold rounded-theme bg-brand-accent-soft text-brand-accent border border-brand-accent/40">
                                                Sắp tới
                                            </span>
                                        )}
                                    </div>
                                    {!isExpired && (
                                        <div className="flex gap-1.5 ml-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <button
                                                onClick={() => handleEdit(season)}
                                                className="p-2 text-brand-accent hover:bg-brand-accent-soft rounded-theme transition-all"
                                                title="Chỉnh sửa"
                                            >
                                                <FaEdit size={14} />
                                            </button>
                                            <button
                                                onClick={() => setDeleteConfirm(season.id)}
                                                className="p-2 text-error-400 hover:bg-error-500/10 rounded-theme transition-all"
                                                title="Xóa"
                                            >
                                                <FaTrash size={14} />
                                            </button>
                                        </div>
                                    )}
                                </div>

                                {/* Season Info */}
                                <div className="space-y-3">
                                    <div className="flex items-start gap-2.5 text-brand-text-muted">
                                        <FaCalendarAlt className="text-success-400 mt-0.5 flex-shrink-0" size={14} />
                                        <div className="flex-1 min-w-0">
                                            <div className="text-xs text-brand-text-muted mb-0.5">Bắt đầu</div>
                                            <div className="text-sm font-medium text-brand-text-main">{formatDate(season.startDate)}</div>
                                        </div>
                                    </div>
                                    <div className="flex items-start gap-2.5 text-brand-text-muted">
                                        <FaCalendarAlt className="text-error-400 mt-0.5 flex-shrink-0" size={14} />
                                        <div className="flex-1 min-w-0">
                                            <div className="text-xs text-brand-text-muted mb-0.5">Kết thúc</div>
                                            <div className="text-sm font-medium text-brand-text-main">{formatDate(season.endDate)}</div>
                                        </div>
                                    </div>
                                    <div className="mt-4 pt-4 border-t border-theme">
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm text-brand-text-muted">Số giải đấu</span>
                                            <span className="text-2xl font-bold text-brand-accent">
                                                {season.tournamentCount || 0}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="flex justify-center items-center gap-2 md:gap-4 pt-2">
                        <button
                            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                            disabled={currentPage === 1}
                            className="btn-outline-theme p-2.5 disabled:opacity-50 disabled:cursor-not-allowed"
                            aria-label="Trang trước"
                        >
                            <FaChevronLeft size={14} />
                        </button>

                        <div className="flex gap-1.5 md:gap-2">
                            {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                                <button
                                    key={page}
                                    onClick={() => setCurrentPage(page)}
                                    className={`px-3 md:px-4 py-2 rounded-theme font-semibold text-sm transition-all ${currentPage === page
                                        ? 'bg-brand-accent text-brand-text-main'
                                        : 'btn-outline-theme'
                                        }`}
                                >
                                    {page}
                                </button>
                            ))}
                        </div>

                        <button
                            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                            disabled={currentPage === totalPages}
                            className="btn-outline-theme p-2.5 disabled:opacity-50 disabled:cursor-not-allowed"
                            aria-label="Trang sau"
                        >
                            <FaChevronRight size={14} />
                        </button>
                    </div>
                )}

                {/* Empty State */}
                {filteredSeasons.length === 0 && (
                    <div className="text-center py-12 md:py-16">
                        <div className="w-20 h-20 mx-auto mb-4 bg-brand-surface-soft rounded-full flex items-center justify-center border border-theme">
                            <FaTrophy className="text-4xl text-brand-text-muted" />
                        </div>
                        <p className="text-lg md:text-xl font-semibold text-brand-text-main mb-1">
                            {seasons.length === 0 ? 'Chưa có mùa giải nào' : `Không có mùa giải nào trong năm ${selectedYear}`}
                        </p>
                        <p className="text-sm text-brand-text-muted mb-6">
                            {seasons.length === 0 ? 'Hãy tạo mùa giải đầu tiên để bắt đầu quản lý' : 'Thử chọn năm khác hoặc tạo mùa giải mới'}
                        </p>
                        {seasons.length === 0 && (
                            <button
                                onClick={() => setShowModal(true)}
                                className="btn-primary-theme px-5 py-2.5 inline-flex items-center gap-2 font-semibold"
                            >
                                <FaPlus /> Thêm Mùa Giải Đầu Tiên
                            </button>
                        )}
                    </div>
                )}
            </div>

            {/* Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
                    <div className="bg-brand-surface rounded-theme shadow-2xl max-w-md w-full border border-theme overflow-hidden">
                        <div className="px-6 py-5 border-b border-theme bg-brand-surface-soft">
                            <div className="mb-1">
                                <p className="text-xs uppercase tracking-widest text-brand-text-muted font-medium">
                                    {editingSeason ? 'Chỉnh sửa' : 'Thêm mới'}
                                </p>
                                <h2 className="text-xl font-bold text-brand-text-main mt-0.5">
                                    {editingSeason ? 'Chỉnh Sửa Mùa Giải' : 'Thêm Mùa Giải Mới'}
                                </h2>
                            </div>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 space-y-5">
                            <div>
                                <label className="block text-sm font-semibold text-brand-text-main mb-2">
                                    Tên Mùa Giải <span className="text-error-500">*</span>
                                    {editingSeason && <span className="text-xs text-warning-400 ml-2 font-normal">(Không thể sửa)</span>}
                                </label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    placeholder="VD: Mùa Giải 2024"
                                    disabled={!!editingSeason}
                                    className="input-theme w-full"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-brand-text-main mb-2">
                                    Ngày Bắt Đầu <span className="text-error-500">*</span>
                                    {editingSeason && <span className="text-xs text-warning-400 ml-2 font-normal">(Không thể sửa)</span>}
                                </label>
                                <div className="relative">
                                    <input
                                        ref={(el) => {
                                            if (el && !editingSeason) {
                                                el.addEventListener('click', () => {
                                                    try { el.showPicker?.(); } catch (e) { }
                                                });
                                            }
                                        }}
                                        type="date"
                                        value={formData.startDate}
                                        onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                                        disabled={!!editingSeason}
                                        className="input-theme w-full pr-12"
                                        style={{
                                            colorScheme: 'dark'
                                        }}
                                    />
                                    <FaCalendarAlt
                                        className={`absolute right-4 top-1/2 -translate-y-1/2 text-brand-accent ${editingSeason ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                                        onClick={(e) => {
                                            if (editingSeason) return;
                                            const input = e.currentTarget.previousElementSibling as HTMLInputElement;
                                            try { input?.showPicker?.(); } catch (err) { input?.focus(); }
                                        }}
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-brand-text-main mb-2">
                                    Ngày Kết Thúc <span className="text-error-500">*</span>
                                </label>
                                <div className="relative">
                                    <input
                                        ref={(el) => {
                                            if (el) {
                                                el.addEventListener('click', () => {
                                                    try { el.showPicker?.(); } catch (e) { }
                                                });
                                            }
                                        }}
                                        type="date"
                                        value={formData.endDate}
                                        onChange={editingSeason ? handleEndDateChange : (e) => setFormData({ ...formData, endDate: e.target.value })}
                                        className={`input-theme w-full pr-12 ${endDateError ? 'border-error-500 focus:ring-error-500/30 focus:border-error-500' : ''}`}
                                        style={{
                                            colorScheme: 'dark'
                                        }}
                                    />
                                    <FaCalendarAlt
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-brand-accent cursor-pointer"
                                        onClick={(e) => {
                                            const input = e.currentTarget.previousElementSibling as HTMLInputElement;
                                            try { input?.showPicker?.(); } catch (err) { input?.focus(); }
                                        }}
                                    />
                                </div>
                                {endDateError && (
                                    <p className="mt-2 text-sm text-error-300 flex items-center gap-1.5">
                                        <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                        </svg>
                                        {endDateError}
                                    </p>
                                )}
                                {isValidatingEndDate && (
                                    <p className="mt-2 text-sm text-brand-text-muted flex items-center gap-1.5">
                                        <svg className="animate-spin h-4 w-4 flex-shrink-0" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        Đang xác thực...
                                    </p>
                                )}
                            </div>

                            <div className="flex gap-3 pt-2">
                                <button
                                    type="submit"
                                    disabled={isSubmitting || !!endDateError || isValidatingEndDate}
                                    className="flex-1 btn-primary-theme px-5 py-2.5 font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                >
                                    {isSubmitting ? (
                                        <>
                                            <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                            </svg>
                                            {editingSeason ? 'Đang cập nhật...' : 'Đang thêm...'}
                                        </>
                                    ) : (
                                        editingSeason ? 'Cập Nhật' : 'Thêm Mới'
                                    )}
                                </button>
                                <button
                                    type="button"
                                    onClick={handleCloseModal}
                                    disabled={isSubmitting}
                                    className="flex-1 btn-outline-theme px-5 py-2.5 font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    Hủy
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {deleteConfirm !== null && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
                    <div className="bg-brand-surface rounded-theme shadow-2xl max-w-md w-full border border-theme overflow-hidden">
                        <div className="px-6 py-5 border-b border-theme bg-brand-surface-soft">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-error-500/20 flex items-center justify-center border border-error-500/40">
                                    <FaTrash className="text-error-400" size={18} />
                                </div>
                                <div>
                                    <p className="text-xs uppercase tracking-widest text-brand-text-muted font-medium">Xác nhận</p>
                                    <h2 className="text-xl font-bold text-brand-text-main mt-0.5">Xóa Mùa Giải</h2>
                                </div>
                            </div>
                        </div>
                        <div className="p-6">
                            <p className="text-brand-text-main mb-4">
                                Bạn có chắc chắn muốn xóa mùa giải <span className="font-bold text-brand-accent">{seasons.find(s => s.id === deleteConfirm)?.name}</span> không?
                            </p>

                            {/* Show tournament count info */}
                            {deleteTournamentCount > 0 && (
                                <div className="mb-4 p-4 bg-error-500/10 border border-error-500/30 rounded-theme">
                                    <p className="text-error-300 flex items-start gap-2 text-sm">
                                        <svg className="w-5 h-5 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                                            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                        </svg>
                                        <span className="font-semibold">Mùa giải này có {deleteTournamentCount} giải đấu đang sử dụng</span>
                                    </p>
                                </div>
                            )}

                            {/* Show validation error */}
                            {deleteError && (
                                <div className="mb-4 p-4 bg-error-500/10 border border-error-500/30 rounded-theme">
                                    <p className="text-error-300 text-sm">{deleteError}</p>
                                </div>
                            )}

                            <div className="flex gap-3 pt-2">
                                <button
                                    onClick={() => deleteConfirm !== null && handleDelete(deleteConfirm)}
                                    disabled={isDeleting || !!deleteError}
                                    className="flex-1 px-5 py-2.5 bg-error-600 text-white rounded-theme hover:bg-error-500 font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                >
                                    {isDeleting ? (
                                        <>
                                            <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                            </svg>
                                            Đang xóa...
                                        </>
                                    ) : 'Xóa'}
                                </button>
                                <button
                                    onClick={() => setDeleteConfirm(null)}
                                    disabled={isDeleting}
                                    className="flex-1 btn-outline-theme px-5 py-2.5 font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    Hủy
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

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
                theme="dark"
                style={{ zIndex: 99999 }}
            />
        </div>
    );
};
