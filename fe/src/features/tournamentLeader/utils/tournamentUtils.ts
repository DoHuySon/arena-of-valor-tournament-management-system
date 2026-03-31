export const removeVietnameseTones = (str: string): string => {
    return str
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d")
        .replace(/Đ/g, "D");
};

/**
 * Calculate time remaining for registration
 */
export const calculateRegistrationTimeLeft = (tournament: any) => {
    if (tournament.status !== 'REGISTRATION_OPEN') return null;
    
    const now = new Date();
    const closeDate = new Date(tournament.registrationCloseDate || tournament.endDate);
    const timeLeft = closeDate.getTime() - now.getTime();
    
    const daysLeft = Math.floor(timeLeft / (1000 * 60 * 60 * 24));
    const hoursLeft = Math.floor((timeLeft % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutesLeft = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
    const secondsLeft = Math.floor((timeLeft % (1000 * 60)) / 1000);
    
    return { daysLeft, hoursLeft, minutesLeft, secondsLeft, totalMilliseconds: timeLeft };
};

/**
 * Calculate days until tournament starts (for PLANNING status)
 */
export const calculateDaysUntilStart = (tournament: any) => {
    if (tournament.status !== 'PLANNING') return null;
    
    const now = new Date();
    now.setHours(0, 0, 0, 0); 
    
    const startDate = new Date(tournament.registrationOpenDate);
    startDate.setHours(0, 0, 0, 0); 
    
    const timeUntilStart = startDate.getTime() - now.getTime();
    const daysUntilStart = Math.ceil(timeUntilStart / (1000 * 60 * 60 * 24)); 
    
    return { daysUntilStart, totalMilliseconds: timeUntilStart };
};

/**
 * Tournament status configuration
 */
export const statusConfig = {
        ONGOING: {
        title: "Đang thi đấu",
        color: "text-green-700",
        bgColor: "bg-white",
        borderColor: "border-green-400",
        badgeColor: "bg-green-100 text-green-700"
    },
    REGISTRATION_OPEN: {
        title: "Đang mở đăng ký",
        color: "text-blue-700",
        bgColor: "bg-white",
        borderColor: "border-blue-400",
        badgeColor: "bg-blue-100 text-blue-700"
    },
    REGISTRATION_CLOSE: {
        title: "Đã đóng đăng ký",
        color: "text-yellow-700",
        bgColor: "bg-white",
        borderColor: "border-yellow-400",
        badgeColor: "bg-yellow-100 text-yellow-700"
    },
    PLANNING: {
        title: "Lên lịch",
        color: "text-purple-700",
        bgColor: "bg-white",
        borderColor: "border-purple-400",
        badgeColor: "bg-purple-100 text-purple-700"
    },
    UPCOMING: {
        title: "Sắp mở đăng ký",
        color: "text-orange-700",
        bgColor: "bg-white",
        borderColor: "border-orange-400",
        badgeColor: "bg-orange-100 text-orange-700"
    },
    FINISHED: {
        title: "Đã kết thúc",
        color: "text-gray-700",
        bgColor: "bg-white",
        borderColor: "border-gray-400",
        badgeColor: "bg-gray-100 text-gray-700"
    },
    CANCELLED: {
        title: "Đã hủy",
        color: "text-red-700",
        bgColor: "bg-white",
        borderColor: "border-red-400",
        badgeColor: "bg-red-100 text-red-700"
    }
} as const;

export type TournamentStatus = keyof typeof statusConfig;

/**
 * Validation errors interface
 */
export interface ValidationError {
    field: string;
    message: string;
}

/**
 * Validate tournament data for create/update/clone operations
 */
export const validateTournamentData = (data: {
    title?: string;
    organizationUnit?: string;
    competitionLocation?: string;
    ongoingStartDate?: string;
    endDate?: string;
    publishDate?: string;
    registrationOpenDate?: string;
    registrationCloseDate?: string;
    registrationFee?: number;
    numberOfTeam?: number;
}): ValidationError[] => {
    const errors: ValidationError[] = [];

    // Validate title (không để khoảng trắng đầu/cuối, không để toàn khoảng trắng)
    if (data.title) {
        if (data.title !== data.title.trim()) {
            errors.push({
                field: 'title',
                message: 'Tên giải đấu không được có khoảng trắng ở đầu hoặc cuối'
            });
        }
        if (data.title.trim() === '') {
            errors.push({
                field: 'title',
                message: 'Tên giải đấu không được để trống hoặc chỉ toàn khoảng trắng'
            });
        }
    }

    // Validate organization unit
    if (data.organizationUnit) {
        if (data.organizationUnit !== data.organizationUnit.trim()) {
            errors.push({
                field: 'organizationUnit',
                message: 'Đơn vị tổ chức không được có khoảng trắng ở đầu hoặc cuối'
            });
        }
        if (data.organizationUnit.trim() === '') {
            errors.push({
                field: 'organizationUnit',
                message: 'Đơn vị tổ chức không được để trống hoặc chỉ toàn khoảng trắng'
            });
        }
    }

    // Validate competition location
    if (data.competitionLocation) {
        if (data.competitionLocation !== data.competitionLocation.trim()) {
            errors.push({
                field: 'competitionLocation',
                message: 'Địa điểm thi đấu không được có khoảng trắng ở đầu hoặc cuối'
            });
        }
        if (data.competitionLocation.trim() === '') {
            errors.push({
                field: 'competitionLocation',
                message: 'Địa điểm thi đấu không được để trống hoặc chỉ toàn khoảng trắng'
            });
        }
    }

    // Validate registration fee (phải là số và không âm)
    if (data.registrationFee !== undefined && data.registrationFee !== null) {
        if (isNaN(data.registrationFee)) {
            errors.push({
                field: 'registrationFee',
                message: 'Lệ phí đăng ký phải là số'
            });
        } else if (data.registrationFee < 0) {
            errors.push({
                field: 'registrationFee',
                message: 'Lệ phí đăng ký không được là số âm'
            });
        }
    }

    // Validate numberOfTeam (phải là số và không âm)
    if (data.numberOfTeam !== undefined && data.numberOfTeam !== null) {
        if (isNaN(data.numberOfTeam)) {
            errors.push({
                field: 'numberOfTeam',
                message: 'Số đội tham gia phải là số'
            });
        } else if (data.numberOfTeam < 0) {
            errors.push({
                field: 'numberOfTeam',
                message: 'Số đội tham gia không được là số âm'
            });
        }
    }

    // Validate dates
    if (data.registrationOpenDate && data.endDate) {
        const registrationOpenDate = new Date(data.registrationOpenDate);
        const endDate = new Date(data.endDate);

        if (registrationOpenDate >= endDate) {
            errors.push({
                field: 'dates',
                message: 'Ngày mở đăng ký phải trước ngày kết thúc'
            });
        }

        // Validate publishDate (phải trước ngày mở đăng ký)
        if (data.publishDate) {
            const publishDate = new Date(data.publishDate);
            
            if (publishDate >= registrationOpenDate) {
                errors.push({
                    field: 'publishDate',
                    message: 'Ngày công bố phải trước ngày mở đăng ký'
                });
            }

            if (data.registrationOpenDate) {
                const registrationOpenDate = new Date(data.registrationOpenDate);
                if (publishDate >= registrationOpenDate) {
                    errors.push({
                        field: 'publishDate',
                        message: 'Ngày công bố phải trước ngày mở đăng ký'
                    });
                }
            }

            if (data.registrationCloseDate) {
                const registrationCloseDate = new Date(data.registrationCloseDate);
                if (publishDate >= registrationCloseDate) {
                    errors.push({
                        field: 'publishDate',
                        message: 'Ngày công bố phải trước ngày đóng đăng ký'
                    });
                }
            }

            if (publishDate >= endDate) {
                errors.push({
                    field: 'publishDate',
                    message: 'Ngày công bố phải trước ngày kết thúc'
                });
            }
        }

        // Validate registrationOpenDate (phải sau publishDate và trước registrationCloseDate)
        if (data.registrationOpenDate) {
            const registrationOpenDate = new Date(data.registrationOpenDate);

            if (data.publishDate) {
                const publishDate = new Date(data.publishDate);
                if (registrationOpenDate <= publishDate) {
                    errors.push({
                        field: 'registrationOpenDate',
                        message: 'Ngày mở đăng ký phải sau ngày công bố'
                    });
                }
            }

            if (data.registrationCloseDate) {
                const registrationCloseDate = new Date(data.registrationCloseDate);
                if (registrationOpenDate >= registrationCloseDate) {
                    errors.push({
                        field: 'registrationOpenDate',
                        message: 'Ngày mở đăng ký phải trước ngày đóng đăng ký'
                    });
                }
            }
        }

        // Validate registrationCloseDate (phải sau registrationOpenDate)
        if (data.registrationCloseDate && data.registrationOpenDate) {
            const registrationCloseDate = new Date(data.registrationCloseDate);
            const registrationOpenDate = new Date(data.registrationOpenDate);

            if (registrationCloseDate <= registrationOpenDate) {
                errors.push({
                    field: 'registrationCloseDate',
                    message: 'Ngày đóng đăng ký phải sau ngày mở đăng ký'
                });
            }
        }
    }

    return errors;
};
