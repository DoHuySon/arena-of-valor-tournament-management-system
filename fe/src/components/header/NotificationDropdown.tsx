// src/components/header/NotificationDropdown.tsx
import { useCallback, useEffect, useState } from "react";
import { Dropdown } from "../ui/dropdown/Dropdown";
//import { DropdownItem } from "../ui/dropdown/DropdownItem";
import { Link } from "react-router-dom";
import {
  connectNotificationSocket,
  subscribeNotification,
} from "../../utils/websocket";
import { useAuth } from "../../context/AuthContext";
import { useCloseOtherDropdown } from "../../features/common/hooks/useCloseOtherDropdown";
import notificationService from "../../features/common/services/notificationService";
import userService from "../../features/user/services/userService";
import { useTournamentHeader } from "../../context/TournamentHeaderContext";
import { useNavigate } from 'react-router-dom';

interface Notification {
  id: number;
  title: string;
  actionUrl: string;
  read: boolean;
  createdAt: string;
  dataJson: string;
  type?: string; // may be inside dataJson
}

export default function NotificationDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const { user } = useAuth();
  const { setTournamentData, tournamentData: headerData } = useTournamentHeader();
  const navigate = useNavigate();

  const closeDropdown = useCallback(() => {
    setIsOpen(false);
  }, []);

  const toggleDropdown = useCallback(() => {
    setIsOpen((prev) => !prev);
  }, []);

  useCloseOtherDropdown(isOpen, closeDropdown);

  const loadNotifications = useCallback (async () => {
    try {
      const [listRes, countRes] = await Promise.all([
        notificationService.getList(0, 20),
        notificationService.getUnreadCount(),
      ]);
      const raw = listRes?.data?.data?.content || [];
      const normalized: Notification[] = raw.map((n: any) => {
        const data = n.dataJson ? (() => { try { return JSON.parse(n.dataJson); } catch { return {}; } })() : {};
        return { ...n, type: n.type || data.type || 'SYSTEM_ANNOUNCEMENT' };
      });
      setNotifications(normalized);
      setUnreadCount(countRes?.data?.data || 0);
      console.log("List response:", listRes?.data);
console.log("Count response:", countRes?.data);
    } catch (err) {
      console.error("Load notifications failed:", err);
    }
  },[]);

  useEffect(() => {
    if (!user?.id) return;
    loadNotifications();
    connectNotificationSocket(user.id.toString());

    const unsubscribe = subscribeNotification((newNoti: Notification) => {
      new Audio("/notification-sound.mp3").play().catch(() => {});
      const data = newNoti.dataJson ? (() => { try { return JSON.parse(newNoti.dataJson); } catch { return {}; } })() : {};
      const normalized = { ...newNoti, type: newNoti.type || (data as any).type || 'SYSTEM_ANNOUNCEMENT' };
      setNotifications((prev) => [normalized, ...prev]);
      setUnreadCount((c) => c + 1);
    });

    return () => unsubscribe();
  }, [user?.id]);

  const markAsRead = async (id: number) => {
    try {
      await notificationService.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (err) {
      console.error("Mark as read failed:", err);
    }
  };

  const markAllAsRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, read: true }))
      );
      setUnreadCount(0);
    } catch (err) {
      console.error("Mark all as read failed:", err);
    }
  };

  const handleAcceptInvite = async (notiId: number, inviteId: number, type: 'team' | 'tournament') => {
    try {
      if (type === 'team') {
        await userService.respondToInvite(inviteId, 'accept');
      } else {
        await userService.respondToTournamentInvite(inviteId, 'accept');

        // Update header context to hide registration button
        if (headerData) {
          setTournamentData({
            ...headerData,
            hasAcceptedInvitation: true
          });
        }
      }

      await markAsRead(notiId);

      // Remove notification from list immediately after successful response
      setNotifications((prev) => prev.filter(n => n.id !== notiId));

      // Reload to sync with server
      await loadNotifications();
    } catch (err: any) {
      console.error('Accept invite failed:', err);
      alert(err?.response?.data?.message || 'Không thể chấp nhận lời mời');
      // Reload on error to show updated status from server
      await loadNotifications();
    }
  };

  const handleRejectInvite = async (notiId: number, inviteId: number, type: 'team' | 'tournament') => {
    try {
      if (type === 'team') {
        await userService.respondToInvite(inviteId, 'decline');
      } else {
        await userService.respondToTournamentInvite(inviteId, 'decline');
      }

      await markAsRead(notiId);

      // Remove notification from list immediately after successful response
      setNotifications((prev) => prev.filter(n => n.id !== notiId));

      // Reload to sync with server
      await loadNotifications();
    } catch (err: any) {
      console.error('Reject invite failed:', err);
      alert(err?.response?.data?.message || 'Không thể từ chối lời mời');
      // Reload on error to show updated status from server
      await loadNotifications();
    }
  };

  return (
    <div className="relative">
      <button
        onClick={toggleDropdown}
        className="relative flex h-11 w-11 items-center justify-center rounded-full bg-brand-surface-soft/60 text-brand-text-main backdrop-blur-md transition hover:bg-brand-surface-soft border border-brand-border-subtle/40"
      >
        <svg
          className="h-6 w-6"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
          />
        </svg>

        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs font-bold text-white shadow-theme-md animate-pulse">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      <Dropdown
        isOpen={isOpen}
        onClose={closeDropdown}
        className="absolute right-0 mt-[17px] flex w-[420px] flex-col rounded-theme border-theme border-brand-border-subtle bg-brand-surface backdrop-blur-xl p-5 shadow-theme-xl"
      >
        <div className="mb-3 flex items-center justify-between border-b border-brand-border-subtle/60 pb-3">
          <h5 className="text-lg font-bold text-brand-text-main">Thông báo</h5>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <>
                <span className="rounded-full bg-red-500/20 border border-red-500/40 px-2.5 py-1 text-xs font-bold text-red-400 shadow-theme-sm">
                  {unreadCount} mới
                </span>
                <button
                  onClick={markAllAsRead}
                  className="text-xs text-brand-accent hover:text-brand-text-main underline decoration-dotted transition-colors"
                  title="Đánh dấu tất cả là đã đọc"
                >
                  Đọc tất cả
                </button>
              </>
            )}
          </div>
        </div>

        <ul className="max-h-96 space-y-1 overflow-y-auto custom-scrollbar pr-1">
          {notifications.length === 0 ? (
            <li className="py-8 text-center text-brand-text-muted">
              Chưa có thông báo nào
            </li>
          ) : (
            notifications.map((noti) => {
              const data = noti.dataJson ? JSON.parse(noti.dataJson) : {};
              const avatar =
                data?.teamLogo ||
                data?.captainAvatar ||
                "/images/user/user-01.jpg";

              const isTeamInvite = noti.type === 'TEAM_INVITE';
              const isTournamentInvite = noti.type === 'TOURNAMENT_INVITE';
              const isInvite = isTeamInvite || isTournamentInvite;

              // Chỉ ẩn action buttons khi đã accept/reject (status !== 'PENDING')
              const inviteStatus = data?.status || 'PENDING';
              const showActions = isInvite && inviteStatus === 'PENDING';

              const handleNotificationClick = async () => {
                // Manual ban notification: navigate to ban detail page
                if (noti.type === 'MANUAL_BAN') {
                  const params = new URLSearchParams({
                    reason: data?.reason || '',
                    duration: data?.duration || '',
                    expireDate: data?.expireDate || '',
                    tournamentLeaderName: data?.tournamentLeaderName || '',
                    evidenceUrls: JSON.stringify(data?.evidenceUrls || [])
                  });
                  if (!noti.read) await markAsRead(noti.id);
                  closeDropdown();
                  navigate(`/ban-detail?${params.toString()}`);
                  return;
                }

                // Lời mời pending: chỉ navigate, KHÔNG đánh dấu đọc (chỉ đánh dấu khi response)
                if (showActions) {
                  if (noti.actionUrl) {
                    closeDropdown();
                    window.location.href = noti.actionUrl;
                  }
                  return;
                }

                // Các thông báo khác: đánh dấu đọc và navigate
                if (!noti.read) await markAsRead(noti.id);
                if (noti.actionUrl) {
                  closeDropdown();
                  window.location.href = noti.actionUrl;
                }
              };

              return (
                <li key={noti.id}>
                  <div
                    onClick={handleNotificationClick}
                    className={`flex flex-col gap-2 rounded-theme p-4 transition-all border-theme cursor-pointer ${
                      !noti.read
                        ? "bg-brand-accent-soft border-brand-accent/40 hover:border-brand-accent shadow-theme-md"
                        : "bg-brand-surface-soft/50 border-brand-border-subtle/40 hover:bg-brand-surface-soft"
                    }`}
                  >
                    <div className="flex gap-3">
                      <div className="relative flex-shrink-0">
                        <img
                          src={avatar}
                          alt="Avatar"
                          className="h-12 w-12 rounded-full object-cover border-2 border-brand-border-subtle/40"
                        />
                        {!noti.read && (
                          <div className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-brand-surface bg-red-500" />
                        )}
                      </div>

                      <div className="flex-1">
                        <p className="text-sm font-medium text-brand-text-main leading-snug line-clamp-2">
                          {noti.title}
                        </p>
                        <p className="mt-1 text-xs text-brand-text-muted">
                          {(() => {
                            const diff =
                              Date.now() - new Date(noti.createdAt).getTime();
                            const m = 60000,
                              h = m * 60,
                              d = h * 24;
                            if (diff < m) return "vừa xong";
                            if (diff < h)
                              return `${Math.floor(diff / m)} phút trước`;
                            if (diff < d)
                              return `${Math.floor(diff / h)} giờ trước`;
                            if (diff < d * 2) return "hôm qua";
                            return `${Math.floor(diff / d)} ngày trước`;
                          })()}
                        </p>

                        {/* Hiển thị trạng thái nếu đã xử lý lời mời */}
                        {isInvite && inviteStatus !== 'PENDING' && (
                          <p className="mt-1 text-xs font-medium">
                            {inviteStatus === 'ACCEPTED' && (
                              <span className="text-green-300">Đã chấp nhận</span>
                            )}
                            {inviteStatus === 'DECLINED' && (
                              <span className="text-red-300">Đã từ chối</span>
                            )}
                            {inviteStatus === 'EXPIRED' && (
                              <span className="text-orange-300">Đã hết hạn</span>
                            )}
                          </p>
                        )}
                      </div>
                    </div>

                    {showActions && (
                      <div className="flex gap-2 mt-2" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => handleRejectInvite(
                            noti.id,
                            data.inviteId || data.id,
                            isTeamInvite ? 'team' : 'tournament'
                          )}
                          className="btn-outline-theme flex-1 px-3 py-1.5 text-xs font-medium border-red-500/40 bg-red-500/15 text-red-400 hover:bg-red-500/25 hover:border-red-500/60"
                        >
                          Từ chối
                        </button>
                        <button
                          onClick={() => handleAcceptInvite(
                            noti.id,
                            data.inviteId || data.id,
                            isTeamInvite ? 'team' : 'tournament'
                          )}
                          className="btn-primary-theme flex-1 px-3 py-1.5 text-xs font-medium bg-green-500/20 border-green-500/40 text-green-400 hover:bg-green-500/30 hover:border-green-500/60"
                        >
                          Chấp nhận
                        </button>
                      </div>
                    )}
                  </div>
                </li>
              );
            })
          )}
        </ul>

        <Link
          to="/notifications"
          onClick={closeDropdown}
          className="btn-outline-theme mt-4 block py-3 text-center text-sm font-medium hover:bg-brand-accent-soft"
        >
          Xem tất cả thông báo
        </Link>
      </Dropdown>
    </div>
  );
}
