import { TeamSuggestion } from "../components/suggestions/TeamSuggestions";
import axiosInstance from "../../../api/axios";

// Fetch team suggestions from the backend API
const getSuggestions = async (): Promise<TeamSuggestion[]> => {
    try {
        const response = await axiosInstance.get('/api/suggestions/teams');
        return response.data.data || [];
    } catch (error) {
        console.error('Error fetching team suggestions:', error);
        return [];
    }
};

// Actions for each suggestion type
const respondToSuggestion = async (suggestionId: string, action: 'action' | 'dismiss'): Promise<void> => {
    try {
        await axiosInstance.post(`/api/suggestions/teams/${suggestionId}/respond`, { action });
    } catch (error) {
        console.error(`Error responding to suggestion ${suggestionId}:`, error);
        throw error;
    }
};

export const teamSuggestionService = {
    getSuggestions,
    respondToSuggestion
};

export default teamSuggestionService;