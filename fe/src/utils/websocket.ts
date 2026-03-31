import { Client, IMessage } from "@stomp/stompjs";
import SockJS from "sockjs-client";
import { GlobalMatchResult, MatchResult } from "../features/tournament/services/matchResultService";
import { NotificationMessage } from "../types/notification";

let client: Client | null = null;
const notificationSubscribers = new Set<(notification: NotificationMessage) => void>();
const matchSubscribers = new Map<string, Set<(match: MatchResult) => void>>();
const bracketAutoPublishSubscribers = new Map<number, Set<(event: BracketAutoPublishEvent) => void>>();
const scheduleAutoPublishSubscribers = new Map<number, Set<(event: ScheduleAutoPublishEvent) => void>>();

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

export const connectNotificationSocket = (userId: string) => {
  if (client?.active) {
    return;
  }

  const wsUrl = import.meta.env.VITE_WS_URL || `${window.location.protocol === "https:" ? "https:" : "http:"}//${window.location.host}/ws`;

  client = new Client({
    webSocketFactory: () => {
      console.log("🔌 Creating SockJS connection to:", wsUrl);
      return new SockJS(wsUrl);
    },
    reconnectDelay: 5000,
    heartbeatIncoming: 4000,
    heartbeatOutgoing: 4000,
    onConnect: () => {
      console.log("✅ Connected to WebSocket");
      console.log("📡 Subscribing to /queue/notifications/" + userId);

      // Subscribe to user notifications
      client?.subscribe(`/queue/notifications/${userId}`, (message: IMessage) => {
        console.log("📩 Received notification:", message.body);
        try {
          const notification: NotificationMessage = JSON.parse(message.body);
          console.log("📮 Parsed notification:", notification);
          notificationSubscribers.forEach((callback) => callback(notification));
        } catch (error) {
          console.error("❌ Error parsing notification:", error);
        }
      });

      // Resubscribe to match updates if any
      matchSubscribers.forEach((_, tournamentId) => {
        subscribeToMatchTopic(tournamentId);
      });

      // Resubscribe to bracket auto publish topics
      bracketAutoPublishSubscribers.forEach((_, tournamentId) => {
        subscribeToBracketAutoPublishTopic(tournamentId);
      });

      // Resubscribe to schedule auto publish topics
      scheduleAutoPublishSubscribers.forEach((_, tournamentId) => {
        subscribeToScheduleAutoPublishTopic(tournamentId);
      });

      // Resubscribe to global match updates if any subscribers exist
      if (globalMatchSubscribers.size > 0) {
        subscribeToGlobalMatchTopic();
      }
    },
    onStompError: (frame) => {
      console.error("❌ STOMP Error - Message:", frame.headers["message"]);
      console.error("❌ STOMP Error - Details:", frame.body);
    },
    onWebSocketError: (event) => {
      console.error("❌ WebSocket Error:", event);
    },
    onDisconnect: () => {
      console.warn("⚠️ WebSocket disconnected");
    },
    debug: (str) => {
      console.log("🔍 STOMP Debug:", str);
    },
  });

  client.activate();
};

const subscribeToMatchTopic = (tournamentId: string) => {
  if (!client?.active) return;

  client.subscribe(`/topic/matches/${tournamentId}`, (message: IMessage) => {
    try {
      const matchUpdate: MatchResult = JSON.parse(message.body);
      const subscribers = matchSubscribers.get(tournamentId);
      subscribers?.forEach((callback) => callback(matchUpdate));
    } catch (error) {
      console.error("❌ Error parsing match update:", error);
    }
  });
};

export const subscribeNotification = (
  callback: (notification: NotificationMessage) => void
): (() => void) => {
  notificationSubscribers.add(callback);
  return () => notificationSubscribers.delete(callback);
};

export const subscribeMatchUpdates = (
  tournamentId: string,
  callback: (match: MatchResult) => void
): (() => void) => {
  if (!matchSubscribers.has(tournamentId)) {
    matchSubscribers.set(tournamentId, new Set());
    subscribeToMatchTopic(tournamentId);
  }

  const subscribers = matchSubscribers.get(tournamentId)!;
  subscribers.add(callback);

  return () => {
    subscribers.delete(callback);
    if (subscribers.size === 0) {
      matchSubscribers.delete(tournamentId);
      // Note: STOMP client doesn't support easy unsubscribe from specific topic without keeping track of subscription object.
      // For simplicity in this refactor, we just stop tracking callbacks.
      // In a more complex app, we'd map tournamentId -> StompSubscription and call unsubscribe().
    }
  };
};

const subscribeToBracketAutoPublishTopic = (tournamentId: number) => {
  if (!client?.active) return;

  client.subscribe(`/topic/brackets/${tournamentId}/auto-publish`, (message: IMessage) => {
    try {
      const event: BracketAutoPublishEvent = JSON.parse(message.body);
      const subscribers = bracketAutoPublishSubscribers.get(tournamentId);
      subscribers?.forEach((callback) => callback(event));
    } catch (error) {
      console.error("❌ Error parsing bracket auto-publish event:", error);
    }
  });
};

const subscribeToScheduleAutoPublishTopic = (tournamentId: number) => {
  if (!client?.active) return;

  client.subscribe(`/topic/schedules/${tournamentId}/auto-publish`, (message: IMessage) => {
    try {
      const event: ScheduleAutoPublishEvent = JSON.parse(message.body);
      const subscribers = scheduleAutoPublishSubscribers.get(tournamentId);
      subscribers?.forEach((callback) => callback(event));
    } catch (error) {
      console.error("❌ Error parsing schedule auto-publish event:", error);
    }
  });
};

export const subscribeBracketAutoPublish = (
  tournamentId: number,
  callback: (event: BracketAutoPublishEvent) => void
): (() => void) => {
  if (!bracketAutoPublishSubscribers.has(tournamentId)) {
    bracketAutoPublishSubscribers.set(tournamentId, new Set());
    subscribeToBracketAutoPublishTopic(tournamentId);
  }

  const subscribers = bracketAutoPublishSubscribers.get(tournamentId)!;
  subscribers.add(callback);

  return () => {
    subscribers.delete(callback);
    if (subscribers.size === 0) {
      bracketAutoPublishSubscribers.delete(tournamentId);
    }
  };
};

export const subscribeScheduleAutoPublish = (
  tournamentId: number,
  callback: (event: ScheduleAutoPublishEvent) => void
): (() => void) => {
  if (!scheduleAutoPublishSubscribers.has(tournamentId)) {
    scheduleAutoPublishSubscribers.set(tournamentId, new Set());
    subscribeToScheduleAutoPublishTopic(tournamentId);
  }

  const subscribers = scheduleAutoPublishSubscribers.get(tournamentId)!;
  subscribers.add(callback);

  return () => {
    subscribers.delete(callback);
    if (subscribers.size === 0) {
      scheduleAutoPublishSubscribers.delete(tournamentId);
    }
  };
};
// Global match updates subscription (for pages showing matches from multiple tournaments)
const globalMatchSubscribers = new Set<(match: GlobalMatchResult) => void>();
let globalMatchSubscription: any = null;

const subscribeToGlobalMatchTopic = () => {
  if (!client?.active || globalMatchSubscription) return;

  console.log("📡 Subscribing to global match updates: /topic/matches/all");
  globalMatchSubscription = client.subscribe("/topic/matches/all", (message: IMessage) => {
    try {
      console.log("📨 Raw message received:", message.body);
      const matchUpdate: GlobalMatchResult = JSON.parse(message.body);
      console.log("📩 Parsed global match update:", matchUpdate);
      console.log("🔍 Keys in object:", Object.keys(matchUpdate));
      globalMatchSubscribers.forEach((cb) => cb(matchUpdate));
    } catch (error) {
      console.error("❌ Error parsing global match update:", error);
    }
  });
};

export const subscribeMatchUpdatesGlobal = (
  callback: (match: GlobalMatchResult) => void
): (() => void) => {
  globalMatchSubscribers.add(callback);

  // Subscribe to global topic if not already subscribed and client is active
  if (!globalMatchSubscription && client?.active) {
    subscribeToGlobalMatchTopic();
  }

  return () => {
    globalMatchSubscribers.delete(callback);
    if (globalMatchSubscribers.size === 0 && globalMatchSubscription) {
      globalMatchSubscription.unsubscribe();
      globalMatchSubscription = null;
    }
  };
};

export const disconnectNotificationSocket = () => {
  if (client) {
    client.deactivate();
    client = null;
  }
  notificationSubscribers.clear();
  matchSubscribers.clear();
  bracketAutoPublishSubscribers.clear();
  scheduleAutoPublishSubscribers.clear();
  globalMatchSubscribers.clear();
  globalMatchSubscription = null;
};
