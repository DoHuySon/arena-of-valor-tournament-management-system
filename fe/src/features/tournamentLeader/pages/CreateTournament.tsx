// src/pages/CreateTournament.tsx
import { useState } from 'react';
import { CreateTournamentForm } from '../components/CreateTournament/TournamentForm';
import CreateTournamentService from '../services/createTournamentService';
import Swal from 'sweetalert2';
import { toast } from 'react-toastify';
import type { TournamentFormData } from '../components/CreateTournament/tournamentFormTypes';
import { formatDateForAPI, formatDateTimeForAPI } from '../utils/dateUtils';

const CreateTournament: React.FC = () => {
    const [isRegistrationFeeEnabled, setIsRegistrationFeeEnabled] = useState(false);

    const handleSubmit = async (data: TournamentFormData) => {
        try {
            const payload = {
                title: data.title.trim(),
                ongoingStartDate: formatDateForAPI(data.ongoingStartDate, false)!,  // LocalDate
                endDate: formatDateForAPI(data.endDate, true)!,  // LocalDate
                seasonId: Number(data.season),
                organizationUnit: data.organizationUnit.trim(),
                bannerUrl: data.bannerUrl || '',
                description: data.description?.trim() || '',
                numberOfTeam: Number(data.numberOfTeam),
                competitionLocation: data.competitionLocation.trim(),
                publishDate: formatDateTimeForAPI(data.publishDate, false),  // LocalDateTime
                registrationOpenDate: formatDateTimeForAPI(data.registrationOpenDate, false),  // LocalDateTime
                registrationCloseDate: formatDateTimeForAPI(data.registrationCloseDate, true),  // LocalDateTime
                registrationFee: isRegistrationFeeEnabled ? Number(data.registrationFee) : 0,
                prizes: data.prizes.map(p => ({
                    rank: Number(p.rank),
                    prizeName: p.prizeName.trim(),
                    amount: p.amount != null ? Number(p.amount)  : null,
                    description: p.description?.trim() || null,
                })),
                timelines: data.timelines.map(t => ({
                    title: t.title.trim(),
                    startDate: formatDateTimeForAPI(t.startDate, false),  // LocalDateTime
                    endDate: t.endDate ? formatDateTimeForAPI(t.endDate, true) : null,  // LocalDateTime
                })),
                regulations: data.regulations.map(r => ({
                    ruleTitle: r.ruleTitle.trim(),
                    ruleContent: r.ruleContent.trim(),
                })),
                rules: data.rules.map(r => ({
                    ruleKey: r.ruleKey,
                    ruleType: r.ruleType,
                    value: r.value,
                    description: r.description?.trim() || null,
                    isRequired: r.isRequired ?? false,
                })),
            };

            console.log('Sending to API:', payload);
            await CreateTournamentService.createTournament(payload);

            toast.success('Giải đấu đã được tạo thành công!', {
                position: 'top-right',
                autoClose: 3000,
            });

            setTimeout(() => {
                window.location.href = '/tournament';
            }, 1500);
        } catch (error: any) {
            const msg = error?.response?.data?.message || error?.message || 'Lỗi không xác định';
            if (error?.response?.status === 401) {
                localStorage.removeItem('accessToken');
                window.location.href = '/login';
                return;
            }
            await Swal.fire({ icon: 'error', title: 'Lỗi!', text: msg, confirmButtonColor: '#ef4444' });
        }
    };

    return (
        <CreateTournamentForm
            onSubmit={handleSubmit}
            isRegistrationFeeEnabled={isRegistrationFeeEnabled}
            setIsRegistrationFeeEnabled={setIsRegistrationFeeEnabled}
        />
    );
};

export default CreateTournament;