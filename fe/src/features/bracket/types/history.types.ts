import { BracketTree, Team } from "./bracket.types";
import { Schedule } from "./schedule.types";

export type HistoryActionType =
    | 'team-swap'
    | 'team-add'
    | 'team-remove'
    | 'schedule-edit'
    | 'location-edit'
    | 'match-edit';

export type HistoryAction = {
    id: string;
    type: HistoryActionType;
    timestamp: number;
    description: string;
    highlightTargets?: {
        matchId?: number;
        teamKey?: 'A' | 'B';
        type: 'team' | 'schedule' | 'location';
    }[];
};

export type HighlightEffect = {
    id: string;
    matchId: number;
    teamKey?: 'A' | 'B';
    color: 'blue' | 'green' | 'yellow';
    timestamp: number;
};

export type BracketSnapshot = {
    tree: BracketTree;
    poolTeams: Team[];
    schedules: Schedule[];
};