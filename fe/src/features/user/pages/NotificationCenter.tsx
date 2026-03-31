import { useEffect, useMemo, useState, useCallback } from "react";
import notificationService from "../../common/services/notificationService";
import userService from "../services/userService";
import { useAuth } from "../../../context/AuthContext";

interface NotificationItem {
  id: number;
  title: string;
  actionUrl: string;
  read: boolean;
  createdAt: string;
  dataJson: string;
  // Backend đôi khi không trả 'type' trực tiếp (nằm trong dataJson) => optional
  type?: string;
}

const typeGroupMap: Record<string, string> = {
  TEAM_INVITE: "Lời mời",
  TOURNAMENT_INVITE: "Lời mời",
  TEAM_INVITE_ACCEPTED: "Lời mời",
  TEAM_INVITE_DECLINED: "Lời mời",
  TOURNAMENT_INVITE_ACCEPTED: "Lời mời",
  TOURNAMENT_INVITE_DECLINED: "Lời mời",
  PAYMENT_REMINDER: "Nhắc nhở",
  TOURNAMENT_START: "Nhắc nhở",
  TOURNAMENT_REGISTRATION_SUCCESS: "Hệ thống",
  TEAM_ACCEPTED: "Hệ thống",
  SYSTEM_ANNOUNCEMENT: "Hệ thống",
};

export default function NotificationCenter() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("Tất cả");
  const [unreadCount, setUnreadCount] = useState(0);

  // --- LOGIC: Load Data ---
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [listRes, countRes] = await Promise.all([
        notificationService.getList(0, 100),
        notificationService.getUnreadCount(),
      ]);
      const raw = listRes?.data?.data?.content || [];
      const normalized: NotificationItem[] = raw.map((n: any) => {
        const data = n.dataJson
          ? (() => {
              try {
                return JSON.parse(n.dataJson);
              } catch {
                return {};
              }
            })()
          : {};
        return {
          ...n,
          type: n.type || data.type || "SYSTEM_ANNOUNCEMENT",
        };
      });
      setNotifications(normalized);
      setUnreadCount(countRes?.data?.data || 0);
    } catch (e) {
      console.error("Load notifications failed", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.id) loadData();
  }, [user?.id, loadData]);

  // --- LOGIC: Actions ---
  const markAsRead = async (id: number) => {
    try {
      await notificationService.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (e) {
      console.error("Mark as read failed", e);
    }
  };

  const markAllAsRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (e) {
      console.error("Mark all failed", e);
    }
  };

  const handleInviteAction = async (
    noti: NotificationItem,
    action: "accept" | "decline",
    e: React.MouseEvent
  ) => {
    e.stopPropagation(); // Ngăn click lan ra ngoài card
    try {
      const data = noti.dataJson ? JSON.parse(noti.dataJson) : {};
      const inviteId = data.inviteId || data.id;
      const t = noti.type || "";
      if (t === "TEAM_INVITE") {
        await userService.respondToInvite(inviteId, action);
      } else if (t === "TOURNAMENT_INVITE") {
        await userService.respondToTournamentInvite(inviteId, action);
      }

      await markAsRead(noti.id);
      await loadData();
    } catch (e: any) {
      // Hiển thị lỗi từ backend hoặc thông báo mặc định
      const msg = e?.response?.data?.message || "Không thể xử lý lời mời";
      alert(msg);
    }
  };

  // --- LOGIC: Filtering & Grouping ---
  const filtered = useMemo(() => {
    return notifications.filter((n) => {
      const nt = n.type || "SYSTEM_ANNOUNCEMENT";
      const group = typeGroupMap[nt] || "Hệ thống";
      const matchFilter = filter === "Tất cả" || group === filter;
      const matchSearch =
        !search || n.title.toLowerCase().includes(search.toLowerCase());
      return matchFilter && matchSearch;
    });
  }, [notifications, search, filter]);

  const grouped = useMemo(() => {
    const g: Record<string, NotificationItem[]> = {
      "Hôm nay": [],
      "Hôm qua": [],
      "Tuần này": [],
      "Cũ hơn": []
    };
    
    const now = Date.now();
    const oneDay = 24 * 60 * 60 * 1000;
    const oneWeek = 7 * oneDay;
    
    filtered.forEach((n) => {
      const diff = now - new Date(n.createdAt).getTime();
      
      if (diff < oneDay) {
        g["Hôm nay"].push(n);
      } else if (diff < 2 * oneDay) {
        g["Hôm qua"].push(n);
      } else if (diff < oneWeek) {
        g["Tuần này"].push(n);
      } else {
        g["Cũ hơn"].push(n);
      }
    });
    
    // Remove empty groups
    Object.keys(g).forEach(key => {
      if (g[key].length === 0) delete g[key];
    });
    
    return g;
  }, [filtered]);

  // --- UI HELPER: Time format ---
  const relativeTime = (iso: string) => {
    const diff = Date.now() - new Date(iso).getTime();
    const m = 60000,
      h = m * 60,
      d = h * 24;
    if (diff < m) return "vừa xong";
    if (diff < h) return `${Math.floor(diff / m)} phút trước`;
    if (diff < d) return `${Math.floor(diff / h)} giờ trước`;
    if (diff < d * 2) return "hôm qua";
    return `${Math.floor(diff / d)} ngày trước`;
  };

  // --- UI HELPER: Icon & Colors ---
  const getIconInfo = (type: string, group: string) => {
    if (group === "Lời mời")
      return { icon: "group_add", color: "text-green-400" };
    if (group === "Nhắc nhở")
      return {
        icon: "notifications_active",
        color: "text-yellow-400",
      };
    if (type === "SYSTEM_ANNOUNCEMENT")
      return { icon: "campaign", color: "text-purple-500" };
    return { icon: "security", color: "text-gray-400" };
  };

  return (
    <div className="min-h-screen font-sans text-white">
      {/* Link font icon nếu project chưa có (có thể bỏ nếu index.html đã có) */}
      <link
        href="https://fonts.googleapis.com/icon?family=Material+Icons+Outlined"
        rel="stylesheet"
      />

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="flex justify-between items-center mb-8">
            <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              Trung tâm thông báo
            </h1>
            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                className="px-4 py-2 text-sm font-medium rounded-xl border border-white/20 bg-white/10 backdrop-blur-sm text-white hover:bg-white/20 hover:border-purple-400/50 transition-all duration-300 shadow-lg hover:shadow-purple-500/20"
              >
                Đánh dấu đã đọc ({unreadCount})
              </button>
            )}
          </div>

          {/* Search & Filter */}
          <div className="mb-6 flex flex-col sm:flex-row gap-4">
            <div className="relative flex-grow">
              <span className="material-icons-outlined absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                search
              </span>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm kiếm thông báo..."
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-white/10 backdrop-blur-xl border border-white/10 focus:ring-2 focus:ring-purple-400 focus:border-purple-400/50 placeholder-gray-400 text-white transition-all outline-none shadow-lg"
              />
            </div>
            <div className="relative">
              <span className="material-icons-outlined absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                filter_list
              </span>
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="w-full sm:w-auto pl-10 pr-10 py-3 rounded-xl appearance-none bg-white/10 backdrop-blur-xl border border-white/10 focus:ring-2 focus:ring-purple-400 focus:border-purple-400/50 text-white cursor-pointer outline-none shadow-lg"
              >
                <option className="bg-gray-800">Tất cả</option>
                <option className="bg-gray-800">Hệ thống</option>
                <option className="bg-gray-800">Lời mời</option>
                <option className="bg-gray-800">Nhắc nhở</option>
              </select>
            </div>
          </div>

          {/* Loading */}
          {loading && (
            <div className="text-center py-10">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-purple-500"></div>
              <p className="mt-2 text-white/60">Đang tải dữ liệu...</p>
            </div>
          )}

          {/* Empty State */}
          {!loading && Object.keys(grouped).length === 0 && (
            <div className="text-center py-12 bg-white/10 backdrop-blur-xl rounded-2xl border border-white/10 shadow-xl">
              <span className="material-icons-outlined text-5xl text-gray-400 mb-3 block">
                notifications_off
              </span>
              <p className="text-white/70 text-lg">
                Không có thông báo nào phù hợp
              </p>
            </div>
          )}

          {/* Notification Lists */}
          <div className="space-y-8">
            {Object.entries(grouped).map(([group, items]) => (
              <div key={group}>
                <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                  <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                    {group}
                  </span>
                  <div className="flex-1 h-px bg-gradient-to-r from-purple-400/20 to-transparent"></div>
                </h2>
                <div className="space-y-3">
                  {items.map((n) => {
                    const data = n.dataJson ? JSON.parse(n.dataJson) : {};
                    const t = n.type || "";
                    const isInviteBase =
                      t === "TEAM_INVITE" || t === "TOURNAMENT_INVITE";
                    const isPending = isInviteBase && data.status === "PENDING";
                    const isResponse =
                      t.endsWith("_ACCEPTED") || t.endsWith("_DECLINED");
                    const { icon, color } = getIconInfo(t, group);

                    // Style logic: Unread vs Read
                    const cardBaseClass =
                      "p-5 rounded-2xl flex items-start gap-4 transition-all duration-300 cursor-pointer border backdrop-blur-xl shadow-lg hover:shadow-xl hover:-translate-y-0.5";
                    const unreadClass =
                      "bg-gradient-to-br from-white/15 to-white/5 border-purple-400/30 hover:border-purple-400/50 shadow-purple-500/10";
                    const readClass =
                      "bg-white/10 border-white/10 hover:bg-white/15 hover:border-white/20";

                    return (
                      <div
                        key={n.id}
                        onClick={async () => {
                          // Lời mời pending: chỉ navigate, KHÔNG đánh dấu đọc (chỉ đánh dấu khi response)
                          if (isPending) {
                            if (n.actionUrl) {
                              window.location.href = n.actionUrl;
                            }
                            return;
                          }
                          
                          // Các thông báo khác: đánh dấu đọc và navigate
                          if (!n.read) await markAsRead(n.id);
                          if (n.actionUrl) {
                            window.location.href = n.actionUrl;
                          }
                        }}
                        className={`${cardBaseClass} ${
                          !n.read ? unreadClass : readClass
                        }`}
                      >
                        {/* Icon with gradient background */}
                        <div
                          className={`flex-shrink-0 w-12 h-12 rounded-xl bg-gradient-to-br ${
                            group === "Lời mời"
                              ? "from-green-400/20 to-emerald-500/10"
                              : group === "Nhắc nhở"
                              ? "from-yellow-400/20 to-orange-500/10"
                              : "from-purple-400/20 to-pink-500/10"
                          } flex items-center justify-center`}
                        >
                          <span
                            className={`material-icons-outlined text-2xl ${color}`}
                          >
                            {icon}
                          </span>
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <p
                            className={`text-white ${
                              !n.read ? "font-bold" : "font-medium"
                            } leading-snug`}
                          >
                            {n.title}
                          </p>

                          {/* Sub-info */}
                          {data.tournamentName && (
                            <p className="text-sm text-gray-300 mt-1.5 flex items-center gap-1.5">
                              <span className="material-icons-outlined text-sm">
                                emoji_events
                              </span>
                              Giải đấu:{" "}
                              <span className="font-medium text-purple-300">
                                {data.tournamentName}
                              </span>
                            </p>
                          )}

                          {/* Invite Response Status */}
                          {isResponse && (
                            <div
                              className={`mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${
                                t.includes("ACCEPTED")
                                  ? "bg-green-500/20 text-green-300 border border-green-500/30"
                                  : "bg-red-500/20 text-red-300 border border-red-500/30"
                              }`}
                            >
                              {t.includes("ACCEPTED")
                                ? "Đã chấp nhận"
                                : "Đã từ chối"}
                            </div>
                          )}

                          {/* Actions for Pending Invites */}
                          {isInviteBase && isPending && (
                            <div className="mt-4 flex gap-2">
                              <button
                                onClick={(e) =>
                                  handleInviteAction(n, "accept", e)
                                }
                                className="flex-1 px-4 py-2.5 text-sm font-medium rounded-xl bg-gradient-to-r from-green-500 to-emerald-600 text-white hover:from-green-600 hover:to-emerald-700 transition-all duration-300 shadow-lg hover:shadow-green-500/30 transform hover:scale-[1.02]"
                              >
                                Chấp nhận
                              </button>
                              <button
                                onClick={(e) =>
                                  handleInviteAction(n, "decline", e)
                                }
                                className="flex-1 px-4 py-2.5 text-sm font-medium rounded-xl bg-gradient-to-r from-red-500 to-rose-600 text-white hover:from-red-600 hover:to-rose-700 transition-all duration-300 shadow-lg hover:shadow-red-500/30 transform hover:scale-[1.02]"
                              >
                                Từ chối
                              </button>
                            </div>
                          )}

                          {/* Time with icon */}
                          <div className="flex items-center gap-1.5 mt-3 text-xs text-gray-400">
                            <span className="material-icons-outlined text-sm">
                              schedule
                            </span>
                            {relativeTime(n.createdAt)}
                          </div>
                        </div>

                        {/* Unread Indicator */}
                        {!n.read && !isPending && (
                          <div className="flex-shrink-0">
                            <div className="w-2.5 h-2.5 rounded-full bg-gradient-to-br from-purple-400 to-pink-500 shadow-lg shadow-purple-500/50 animate-pulse"></div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
