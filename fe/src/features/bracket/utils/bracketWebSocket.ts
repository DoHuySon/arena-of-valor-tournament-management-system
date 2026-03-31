// WebSocket riêng cho bracket và schedule auto publish events sử dụng SockJS + STOMP

// Polyfill for global (required by sockjs-client in browser environment)
if (typeof (globalThis as any).global === 'undefined') {
    (globalThis as any).global = globalThis;
}

import { Client, IMessage, StompSubscription } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

// Types cho auto publish events
export type BracketAutoPublishEvent = {
    type: 'BRACKET_AUTO_PUBLISH';
    tournamentId: number;
    bracketId: number;
    status: 'SUCCESS' | 'FAILED' | 'PENDING';
    message?: string;
    publishedAt?: string;
};

export type ScheduleAutoPublishEvent = {
    type: 'SCHEDULE_AUTO_PUBLISH';
    tournamentId: number;
    bracketId: number;
    scheduleVersionId?: number;
    status: 'SUCCESS' | 'FAILED' | 'PENDING';
    message?: string;
    publishedAt?: string;
};

// Match live update event (MatchResultDTO rút gọn cho FE)
export type MatchResultEvent = {
    id: number;
    roundName?: string;
    roundNumber?: number;
    matchOrder?: number;
    teamA?: {
        registrationId?: number;
        name?: string;
        logoUrl?: string;
    } | null;
    teamB?: {
        registrationId?: number;
        name?: string;
        logoUrl?: string;
    } | null;
    scoreA?: number | null;
    scoreB?: number | null;
    winnerId?: number | null;
    winnerName?: string | null;
    status?: string; // MatchStatus
    statusDisplay?: string;
    format?: string;
    scheduledTime?: string | null;
    actualStartTime?: string | null;
    actualEndTime?: string | null;
    bye?: boolean;
    thirdPlace?: boolean;
    finishType?: string | null;
    errors?: string[] | null;
    warnings?: string[] | null;
};

// STOMP Client instance riêng cho bracket
let stompClient: Client | null = null;
const bracketAutoPublishSubscribers = new Map<number, Set<(event: BracketAutoPublishEvent) => void>>();
const scheduleAutoPublishSubscribers = new Map<number, Set<(event: ScheduleAutoPublishEvent) => void>>();
const matchLiveSubscribers = new Map<number, Set<(event: MatchResultEvent) => void>>();
const activeBracketSubscriptions = new Map<number, StompSubscription>();
const activeScheduleSubscriptions = new Map<number, StompSubscription>();
const activeMatchSubscriptions = new Map<number, StompSubscription>();

export const connectBracketWebSocket = (_userId: string) => {
    if (stompClient?.connected || stompClient?.active) {
        return;
    }

    const apiBaseUrl = (import.meta as any).env?.VITE_API_BASE_URL || "http://localhost:8080";
    const sockJsUrl = `${apiBaseUrl}/ws`;

    stompClient = new Client({
        webSocketFactory: () => new SockJS(sockJsUrl) as any,
        reconnectDelay: 3000,
        heartbeatIncoming: 4000,
        heartbeatOutgoing: 4000,
        onConnect: () => {
            console.log('[BracketWebSocket] Connected successfully');
            bracketAutoPublishSubscribers.forEach((_, tournamentId) => {
                subscribeToBracketTopic(tournamentId);
            });
            scheduleAutoPublishSubscribers.forEach((_, tournamentId) => {
                subscribeToScheduleTopic(tournamentId);
            });
            matchLiveSubscribers.forEach((_, tournamentId) => {
                subscribeToMatchTopic(tournamentId);
            });
        },
        onStompError: (frame) => {
            console.error("[BracketWebSocket] STOMP error:", frame);
        },
        onWebSocketError: (event) => {
            console.error("[BracketWebSocket] WebSocket error:", event);
        },
        onDisconnect: () => {
            activeBracketSubscriptions.clear();
            activeScheduleSubscriptions.clear();
            activeMatchSubscriptions.clear();
        },
    });

    stompClient.activate();
};

const subscribeToBracketTopic = (tournamentId: number) => {
    if (!stompClient?.connected) return;

    const destination = `/topic/brackets/${tournamentId}/auto-publish`;
    const subscription = stompClient.subscribe(destination, (message: IMessage) => {
        try {
            const data = JSON.parse(message.body);
            if (data.type === 'BRACKET_AUTO_PUBLISH' && data.tournamentId === tournamentId) {
                const subscribers = bracketAutoPublishSubscribers.get(tournamentId);
                subscribers?.forEach((callback) => callback(data));
            }
        } catch (error) {
            console.error("[BracketWebSocket] Parse bracket message error:", error);
        }
    });

    activeBracketSubscriptions.set(tournamentId, subscription);
};

const subscribeToScheduleTopic = (tournamentId: number) => {
    if (!stompClient?.connected) return;

    const destination = `/topic/schedules/${tournamentId}/auto-publish`;
    const subscription = stompClient.subscribe(destination, (message: IMessage) => {
        try {
            const data = JSON.parse(message.body);
            if (data.type === 'SCHEDULE_AUTO_PUBLISH' && data.tournamentId === tournamentId) {
                const subscribers = scheduleAutoPublishSubscribers.get(tournamentId);
                subscribers?.forEach((callback) => callback(data));
            }
        } catch (error) {
            console.error("[BracketWebSocket] Parse schedule message error:", error);
        }
    });

    activeScheduleSubscriptions.set(tournamentId, subscription);
};

const subscribeToMatchTopic = (tournamentId: number) => {
    if (!stompClient?.connected) return;

    // BE: /topic/matches/{tournamentId}
    const destination = `/topic/matches/${tournamentId}`;
    console.log('[BracketWebSocket] Subscribing to match topic:', destination);
    const subscription = stompClient.subscribe(destination, (message: IMessage) => {
        try {
            const data: MatchResultEvent = JSON.parse(message.body);
            console.log('[BracketWebSocket] Received match update:', data);
            const subscribers = matchLiveSubscribers.get(tournamentId);
            subscribers?.forEach((callback) => callback(data));
        } catch (error) {
            console.error('[BracketWebSocket] Parse match message error:', error);
        }
    });

    activeMatchSubscriptions.set(tournamentId, subscription);
};


export const subscribeBracketAutoPublish = (
    tournamentId: number,
    callback: (event: BracketAutoPublishEvent) => void
): (() => void) => {
    if (!bracketAutoPublishSubscribers.has(tournamentId)) {
        bracketAutoPublishSubscribers.set(tournamentId, new Set());
    }

    const subscribers = bracketAutoPublishSubscribers.get(tournamentId)!;
    subscribers.add(callback);

    if (stompClient?.connected) {
        subscribeToBracketTopic(tournamentId);
    }

    return () => {
        subscribers.delete(callback);
        if (subscribers.size === 0) {
            bracketAutoPublishSubscribers.delete(tournamentId);
            const subscription = activeBracketSubscriptions.get(tournamentId);
            if (subscription) {
                subscription.unsubscribe();
                activeBracketSubscriptions.delete(tournamentId);
            }
        }
    };
};

export const subscribeScheduleAutoPublish = (
    tournamentId: number,
    callback: (event: ScheduleAutoPublishEvent) => void
): (() => void) => {
    if (!scheduleAutoPublishSubscribers.has(tournamentId)) {
        scheduleAutoPublishSubscribers.set(tournamentId, new Set());
    }

    const subscribers = scheduleAutoPublishSubscribers.get(tournamentId)!;
    subscribers.add(callback);

    if (stompClient?.connected) {
        subscribeToScheduleTopic(tournamentId);
    }

    return () => {
        subscribers.delete(callback);
        if (subscribers.size === 0) {
            scheduleAutoPublishSubscribers.delete(tournamentId);
            const subscription = activeScheduleSubscriptions.get(tournamentId);
            if (subscription) {
                subscription.unsubscribe();
                activeScheduleSubscriptions.delete(tournamentId);
            }
        }
    };
};

export const subscribeMatchLive = (
    tournamentId: number,
    callback: (event: MatchResultEvent) => void
): (() => void) => {
    if (!matchLiveSubscribers.has(tournamentId)) {
        matchLiveSubscribers.set(tournamentId, new Set());
    }

    const subscribers = matchLiveSubscribers.get(tournamentId)!;
    subscribers.add(callback);

    if (stompClient?.connected) {
        subscribeToMatchTopic(tournamentId);
    }

    return () => {
        subscribers.delete(callback);
        if (subscribers.size === 0) {
            matchLiveSubscribers.delete(tournamentId);
            const subscription = activeMatchSubscriptions.get(tournamentId);
            if (subscription) {
                subscription.unsubscribe();
                activeMatchSubscriptions.delete(tournamentId);
            }
        }
    };
};


export const disconnectBracketWebSocket = () => {
    if (stompClient) {
        stompClient.deactivate();
        stompClient = null;
    }
    activeBracketSubscriptions.clear();
    activeScheduleSubscriptions.clear();
    activeMatchSubscriptions.clear();
    bracketAutoPublishSubscribers.clear();
    scheduleAutoPublishSubscribers.clear();
    matchLiveSubscribers.clear();
};
