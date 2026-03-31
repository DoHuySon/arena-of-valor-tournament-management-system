export type BracketVersion = {
    id: string;
    name: string;
    teamCount: number;
    rounds: number;
    isOfficial?: boolean;
};

export type ScheduleVersion = {
    id: string;
    version: string;
    matchCount: number;
    startDate: string;
    endDate: string;
    timeSlot: 'morning' | 'afternoon' | 'evening' | 'weekend';
    bracketId?: string;
    createdAt?: string;
    updatedAt?: string;
};
