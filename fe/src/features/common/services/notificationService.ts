import axios from "../../../api/axios";
import { NotificationPage } from "../../../types/notification";
const notificationService = {
  getList: (page = 0, size = 20) =>
    axios.get<{ code: number; message: string; data: NotificationPage }>("/api/notifications", {
      params: { page, size },
    }),

  getUnreadCount: () =>
    axios.get<{ code: number; message: string; data: number }>("/api/notifications/unread-count"),

  markAsRead: (id: number) =>
    axios.patch(`/api/notifications/${id}/read`),

  markAllAsRead: () =>
    axios.put("/api/notifications/mark-all-read"),

  getPreferences: () =>
    axios.get("/api/notifications/preferences"),
};

export default notificationService;