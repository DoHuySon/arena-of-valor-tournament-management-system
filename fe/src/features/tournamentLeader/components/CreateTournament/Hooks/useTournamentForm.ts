// src/tournamentLeader/components/tournament/hooks/useTournamentForm.ts
import { useForm, useFieldArray, UseFormReturn } from 'react-hook-form';
import type { TournamentFormData } from '../tournamentFormTypes'; // ĐÚNG ĐƯỜNG DẪN

export const useTournamentForm = (): UseFormReturn<TournamentFormData> & {
    prizeArray: ReturnType<typeof useFieldArray<TournamentFormData, 'prizes'>>;
    timelineArray: ReturnType<typeof useFieldArray<TournamentFormData, 'timelines'>>;
    regulationArray: ReturnType<typeof useFieldArray<TournamentFormData, 'regulations'>>;
    ruleArray: ReturnType<typeof useFieldArray<TournamentFormData, 'rules'>>;
} => {
    const methods = useForm<TournamentFormData>({
        mode: 'onChange',
        defaultValues: {
            title: '',
            organizationUnit: '',
            numberOfTeam: 0,
            season: '',
            publishDate: '',
            registrationOpenDate: '',
            registrationCloseDate: '',
            endDate: '',
            isRegistrationFeeEnabled: false,
            registrationFee: 0,
            competitionLocation: '',
            description: '',
            bannerUrl: '',
            prizes: [],
            timelines: [],
            regulations: [],
            rules: [],
        },
    });

    const prizeArray = useFieldArray({
        control: methods.control,
        name: 'prizes' as const, // ← as const để giữ literal type
    });

    const timelineArray = useFieldArray({
        control: methods.control,
        name: 'timelines' as const,
    });

    const regulationArray = useFieldArray({
        control: methods.control,
        name: 'regulations' as const,
    });

    const ruleArray = useFieldArray({
        control: methods.control,
        name: 'rules' as const,
    });

    return {
        ...methods,
        prizeArray,
        timelineArray,
        regulationArray,
        ruleArray,
    };
};