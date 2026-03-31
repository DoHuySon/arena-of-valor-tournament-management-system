// Polyfill for global (required by sockjs-client in browser environment)
if (typeof (globalThis as any).global === 'undefined') {
    (globalThis as any).global = globalThis;
}

import { Client, IMessage } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import type { PublicBracketTreeNode } from '../types/publicBracket.types';

// Match update type (without children - structure doesn't change)
export type MatchUpdateData = Omit<PublicBracketTreeNode, 'leftChild' | 'rightChild'>;

// WebSocket message type for match updates
export type MatchUpdateMessage = {
    tournamentId: number;
    match: MatchUpdateData; // Match data without children - frontend trusts backend completely
};

// STOMP Client instance for public bracket
let stompClient: Client | null = null;
const matchUpdateSubscribers = new Map<number, Set<(update: MatchUpdateMessage) => void>>();
const activeSubscriptions = new Map<number, any>(); // Map<tournamentId, StompSubscription>

/**
 * Connect to WebSocket for public bracket updates
 * Uses STOMP over SockJS
 */
export const connectPublicBracketWebSocket = () => {
    if (stompClient?.connected || stompClient?.active) {
        console.log('[PublicBracketWebSocket] Already connected');
        return;
    }

    const apiBaseUrl = (import.meta as any).env?.VITE_API_BASE_URL || 'http://localhost:8084';
    const sockJsUrl = `${apiBaseUrl}/ws/public`;

    console.log('[PublicBracketWebSocket] Connecting to:', sockJsUrl);

    stompClient = new Client({
        webSocketFactory: () => new SockJS(sockJsUrl) as any,
        reconnectDelay: 3000,
        heartbeatIncoming: 4000,
        heartbeatOutgoing: 4000,
        onConnect: () => {
            console.log('[PublicBracketWebSocket] Connected to WebSocket');

            // Resubscribe to all active tournament subscriptions
            matchUpdateSubscribers.forEach((_, tournamentId) => {
                if (!activeSubscriptions.has(tournamentId)) {
                    const topic = `/topic/public/tournaments/${tournamentId}/matches`;
                    console.log(`[PublicBracketWebSocket] 📡 Resubscribing to: ${topic}`);

                    const subscription = stompClient!.subscribe(topic, (message: IMessage) => {
                        try {
                            const update: MatchUpdateMessage = JSON.parse(message.body);
                            console.log(`[PublicBracketWebSocket] Received match update for tournament ${tournamentId}:`, update);

                            // Notify all subscribers for this tournament
                            const subscribers = matchUpdateSubscribers.get(tournamentId);
                            if (subscribers) {
                                subscribers.forEach((cb) => {
                                    try {
                                        cb(update);
                                    } catch (error) {
                                        console.error('[PublicBracketWebSocket] Error in subscriber callback:', error);
                                    }
                                });
                            }
                        } catch (error) {
                            console.error('[PublicBracketWebSocket] Error parsing match update:', error, message.body);
                        }
                    });

                    activeSubscriptions.set(tournamentId, subscription);
                }
            });
        },
        onStompError: (frame) => {
            console.error('[PublicBracketWebSocket] STOMP error:', frame);
        },
        onWebSocketError: (event) => {
            console.error('[PublicBracketWebSocket] WebSocket error:', event);
        },
        onDisconnect: () => {
            console.warn('[PublicBracketWebSocket] WebSocket disconnected');
            activeSubscriptions.clear();
        }
    });

    stompClient.activate();
};

/**
 * Subscribe to match updates for a specific tournament
 * Topic: /topic/public/tournaments/{tournamentId}/matches
 *
 * @param tournamentId Tournament ID
 * @param callback Callback function to handle match updates
 * @returns Unsubscribe function
 */
export const subscribeToTournamentMatches = (
    tournamentId: number,
    callback: (update: MatchUpdateMessage) => void
): (() => void) => {
    console.log(`[PublicBracketWebSocket] Subscribing to tournament ${tournamentId} matches`);

    // Add callback to subscribers
    if (!matchUpdateSubscribers.has(tournamentId)) {
        matchUpdateSubscribers.set(tournamentId, new Set());
    }
    matchUpdateSubscribers.get(tournamentId)!.add(callback);

    // If already subscribed, just return unsubscribe function
    if (activeSubscriptions.has(tournamentId)) {
        return () => {
            const subscribers = matchUpdateSubscribers.get(tournamentId);
            if (subscribers) {
                subscribers.delete(callback);
                if (subscribers.size === 0) {
                    // No more subscribers, unsubscribe from topic
                    const subscription = activeSubscriptions.get(tournamentId);
                    if (subscription) {
                        subscription.unsubscribe();
                        activeSubscriptions.delete(tournamentId);
                        console.log(`[PublicBracketWebSocket] Unsubscribed from tournament ${tournamentId}`);
                    }
                    matchUpdateSubscribers.delete(tournamentId);
                }
            }
        };
    }

    // Subscribe to topic if client is connected
    if (stompClient?.connected) {
        const topic = `/topic/public/tournaments/${tournamentId}/matches`;
        console.log(`[PublicBracketWebSocket] 📡 Subscribing to: ${topic}`);

        const subscription = stompClient.subscribe(topic, (message: IMessage) => {
            try {
                const update: MatchUpdateMessage = JSON.parse(message.body);
                console.log(`[PublicBracketWebSocket] 📩 Received match update for tournament ${tournamentId}:`, update);

                // Notify all subscribers for this tournament
                const subscribers = matchUpdateSubscribers.get(tournamentId);
                if (subscribers) {
                    subscribers.forEach((cb) => {
                        try {
                            cb(update);
                        } catch (error) {
                            console.error('[PublicBracketWebSocket] Error in subscriber callback:', error);
                        }
                    });
                }
            } catch (error) {
                console.error('[PublicBracketWebSocket] Error parsing match update:', error, message.body);
            }
        });

        activeSubscriptions.set(tournamentId, subscription);
    } else {
        // Client not connected yet, will subscribe on connect
        console.log('[PublicBracketWebSocket] Client not connected, will subscribe on connect');
    }

    // Return unsubscribe function
    return () => {
        const subscribers = matchUpdateSubscribers.get(tournamentId);
        if (subscribers) {
            subscribers.delete(callback);
            if (subscribers.size === 0) {
                // No more subscribers, unsubscribe from topic
                const subscription = activeSubscriptions.get(tournamentId);
                if (subscription) {
                    subscription.unsubscribe();
                    activeSubscriptions.delete(tournamentId);
                    console.log(`[PublicBracketWebSocket] Unsubscribed from tournament ${tournamentId}`);
                }
                matchUpdateSubscribers.delete(tournamentId);
            }
        }
    };
};

/**
 * Disconnect WebSocket
 */
export const disconnectPublicBracketWebSocket = () => {
    if (stompClient) {
        console.log('[PublicBracketWebSocket] Disconnecting...');
        stompClient.deactivate();
        stompClient = null;
        matchUpdateSubscribers.clear();
        activeSubscriptions.clear();
    }
};

/**
 * Check if WebSocket is connected
 */
export const isPublicBracketWebSocketConnected = (): boolean => {
    return stompClient?.connected || false;
};
