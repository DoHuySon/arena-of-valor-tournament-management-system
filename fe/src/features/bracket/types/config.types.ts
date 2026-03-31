export type SeedingMethod = 'TOP_SEED_VS_BOTTOM_SEED' | 'RANDOM';

export type SeedTeam = {
    id: number;
    name: string;
    seedNumber: number;
};

export type BracketConfig = {
    name: string;
    preferByeForSeededTeams: boolean;
    seedingMethod: SeedingMethod;
    seedTeams: SeedTeam[];
    randomFactor?: number;
};

export type BracketVersion = {
    id: number;
    name: string;
    teamCount: number;
    rounds: number;
    isOfficial?: boolean;
};