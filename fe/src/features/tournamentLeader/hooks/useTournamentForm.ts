import { useState, useCallback } from 'react';
import { toast } from 'react-toastify';
import { Tournament, TournamentPrize, TournamentRegulation, TournamentRule, TournamentTimeline } from '../types/index';

interface UseTournamentFormReturn {
    formData: Partial<Tournament>;
    prizes: TournamentPrize[];
    regulations: TournamentRegulation[];
    rules: TournamentRule[];
    timelines: TournamentTimeline[];
    setFormData: React.Dispatch<React.SetStateAction<Partial<Tournament>>>;
    setPrizes: React.Dispatch<React.SetStateAction<TournamentPrize[]>>;
    setRegulations: React.Dispatch<React.SetStateAction<TournamentRegulation[]>>;
    setRules: React.Dispatch<React.SetStateAction<TournamentRule[]>>;
    setTimelines: React.Dispatch<React.SetStateAction<TournamentTimeline[]>>;
    handleChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
    handleFileSelect: (file: File) => void;
    handleRemoveBanner: () => void;
    validateForm: () => boolean;
    resetForm: () => void;
}

export const useTournamentForm = (initialData?: Partial<Tournament>): UseTournamentFormReturn => {
    const [formData, setFormData] = useState<Partial<Tournament>>(initialData || {
        bannerUrl: "",
        bannerFile: undefined,
        seasonId: 0
    });
    const [prizes, setPrizes] = useState<TournamentPrize[]>([]);
    const [regulations, setRegulations] = useState<TournamentRegulation[]>([]);
    const [rules, setRules] = useState<TournamentRule[]>([]);
    const [timelines, setTimelines] = useState<TournamentTimeline[]>([]);

    const handleChange = useCallback((
        e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
    ) => {
        const { name, value } = e.target;
        
        if ((name === 'startDate' || name === 'endDate') && value) {
            const dateValue = new Date(value);
            const year = dateValue.getFullYear();
            if (year < 2000 || year > 2100) {
                toast.error("Năm phải nằm trong khoảng 2000-2100");
                return;
            }
        }
        
        setFormData((prev) => ({ ...prev, [name]: value }));
    }, []);

    const handleFileSelect = useCallback((file: File) => {
        if (file.size > 5 * 1024 * 1024) {
            toast.error("Kích thước file không được vượt quá 5MB");
            return;
        }
        if (!file.type.startsWith("image/")) {
            toast.error("Chỉ chấp nhận file ảnh");
            return;
        }
        setFormData((prev) => ({ ...prev, bannerFile: file }));
    }, []);

    const handleRemoveBanner = useCallback(() => {
        setFormData((prev) => ({ ...prev, bannerUrl: undefined, bannerFile: undefined }));
    }, []);

    const validateForm = useCallback(() => {
        if (!formData.title?.trim()) {
            toast.error("Vui lòng nhập tên giải đấu");
            return false;
        }
        if (!formData.registrationOpenDate) {
            toast.error("Vui lòng chọn ngày mở đăng ký");
            return false;
        }
        if (!formData.endDate) {
            toast.error("Vui lòng chọn ngày kết thúc");
            return false;
        }
        if (!formData.competitionLocation?.trim()) {
            toast.error("Vui lòng nhập địa điểm thi đấu");
            return false;
        }
        if (!formData.numberOfTeam || formData.numberOfTeam < 2) {
            toast.error("Số đội tham gia phải lớn hơn hoặc bằng 2");
            return false;
        }
        if (new Date(formData.registrationOpenDate) >= new Date(formData.endDate)) {
            toast.error("Ngày mở đăng ký phải trước ngày kết thúc");
            return false;
        }
        return true;
    }, [formData]);

    const resetForm = useCallback(() => {
        setFormData({
            bannerUrl: "",
            bannerFile: undefined,
            seasonId: 0
        });
        setPrizes([]);
        setRegulations([]);
        setRules([]);
        setTimelines([]);
    }, []);

    return {
        formData,
        prizes,
        regulations,
        rules,
        timelines,
        setFormData,
        setPrizes,
        setRegulations,
        setRules,
        setTimelines,
        handleChange,
        handleFileSelect,
        handleRemoveBanner,
        validateForm,
        resetForm
    };
};
