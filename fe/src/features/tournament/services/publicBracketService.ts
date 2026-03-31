import axiosInstance from '../../../api/axios';
import type { PublicBracketTree, PublicSchedule, BracketPublishStatus, PublicBracketTreeNode } from '../types/publicBracket.types';

export interface PublicBracketData {
    bracketTree: PublicBracketTree | null;
    schedules: Map<number, PublicSchedule>;
    isBracketPublished: boolean;
    isSchedulePublished?: boolean;
}

const publicBracketService = {
    /**
     * Get bracket publish status (metadata)
     * This should be called first to check if bracket and schedule are published
     * 
     * @param tournamentId Tournament ID
     * @returns Publish status information
     * 
     * API Endpoint: GET /api/public/tournaments/{tournamentId}/bracket/status
     */
    async getBracketPublishStatus(tournamentId: string): Promise<BracketPublishStatus> {
        console.log('publicBracketService.getBracketPublishStatus called with tournamentId:', tournamentId);

        const response = await axiosInstance.get(`/api/public/tournaments/${tournamentId}/bracket/status`);
        return response.data.data;
    },

    /**
     * Load bracket tree for a tournament
     * Only call this if isBracketPublished = true
     * 
     * @param tournamentId Tournament ID
     * @returns Bracket tree
     * 
     * API Endpoint: GET /api/public/tournaments/{tournamentId}/bracket/tree
     */
    async loadBracketTree(tournamentId: string): Promise<PublicBracketTree | null> {
        console.log('publicBracketService.loadBracketTree called with tournamentId:', tournamentId);

        const response = await axiosInstance.get(`/api/public/tournaments/${tournamentId}/bracket/tree`);
        return response.data.data;
    },

    /**
     * Load schedules for a tournament
     * Only call this if isSchedulePublished = true
     * 
     * @param tournamentId Tournament ID
     * @returns Map of matchId to schedule
     * 
     * API Endpoint: GET /api/public/tournaments/{tournamentId}/bracket/schedules
     */
    async loadSchedules(tournamentId: string): Promise<Map<number, PublicSchedule>> {
        console.log('publicBracketService.loadSchedules called with tournamentId:', tournamentId);

        const response = await axiosInstance.get(`/api/public/tournaments/${tournamentId}/bracket/schedules`);
        const schedules = response.data.data || [];
        const scheduleMap = new Map<number, PublicSchedule>();
        schedules.forEach((schedule: PublicSchedule) => {
            scheduleMap.set(schedule.matchId, schedule);
        });
        console.log('Loaded schedules:', scheduleMap.size);
        return scheduleMap;
    },

    /**
     * Load public bracket data for a tournament (legacy method, kept for backward compatibility)
     * This method loads everything in one call - use getBracketPublishStatus + loadBracketTree + loadSchedules instead
     * 
     * @param tournamentId Tournament ID
     * @returns Bracket data including tree, schedules, and published status
     * 
     * API Endpoint: GET /api/public/tournaments/{tournamentId}/bracket
     */
    async loadBracketData(tournamentId: string): Promise<PublicBracketData> {
        console.log('publicBracketService.loadBracketData called with tournamentId:', tournamentId);

        // Step 1: Get publish status
        const status = await this.getBracketPublishStatus(tournamentId);

        // Step 2: Load bracket tree if published
        let bracketTree: PublicBracketTree | null = null;
        if (status.isBracketPublished) {
            bracketTree = await this.loadBracketTree(tournamentId);
        }

        // Step 3: Load schedules if published
        let schedules = new Map<number, PublicSchedule>();
        if (status.isSchedulePublished) {
            schedules = await this.loadSchedules(tournamentId);
        }

        const result: PublicBracketData = {
            bracketTree,
            schedules,
            isBracketPublished: status.isBracketPublished,
            isSchedulePublished: status.isSchedulePublished,
        };

        console.log('Returning data:', result);
        return result;
    },


    /**
     * Get match details by match ID
     * Returns detailed information about a specific match
     * 
     * @param tournamentId Tournament ID
     * @param matchId Match ID
     * @returns Match details including teams, scores, schedule, etc.
     * 
     * API Endpoint: GET /api/public/tournaments/{tournamentId}/matches/{matchId}
     */
    async getMatchDetails(tournamentId: string, matchId: number): Promise<PublicBracketTreeNode | null> {
        console.log('publicBracketService.getMatchDetails called with tournamentId:', tournamentId, 'matchId:', matchId);

        const response = await axiosInstance.get(`/api/public/tournaments/${tournamentId}/matches/${matchId}`);
        return response.data.data;
    },

    /**
     * Refresh bracket data
     * Reload bracket tree and schedules (useful for polling or manual refresh)
     * 
     * @param tournamentId Tournament ID
     * @returns Updated bracket data
     */
    async refreshBracketData(tournamentId: string): Promise<PublicBracketData> {
        // Same as loadBracketData, but semantically indicates a refresh operation
        return this.loadBracketData(tournamentId);
    },
};

export default publicBracketService;

