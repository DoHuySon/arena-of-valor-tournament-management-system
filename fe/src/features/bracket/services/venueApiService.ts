import axiosInstance from '../../../api/axios';
import { Venue } from '../types/schedule.types';

const unwrap = <T>(payload: any): T => {
    if (!payload) return payload;
    if (payload.data !== undefined) return payload.data;
    return payload;
};

export const venueApiService = {
    async loadVenues(): Promise<Venue[]> {
        const { data } = await axiosInstance.get('/api/venues');
        return unwrap<Venue[]>(data);
    },

    async getVenueById(venueId: number): Promise<Venue> {
        const { data } = await axiosInstance.get(`/api/venues/${venueId}`);
        return unwrap<Venue>(data);
    },

    async createVenue(venue: { name: string; maxConcurrentMatches: number }): Promise<Venue> {
        const { data } = await axiosInstance.post('/api/venues', venue);
        return unwrap<Venue>(data);
    },

    async updateVenue(venueId: number, venue: { name: string; maxConcurrentMatches: number }): Promise<Venue> {
        const { data } = await axiosInstance.put(`/api/venues/${venueId}`, venue);
        return unwrap<Venue>(data);
    },
};

