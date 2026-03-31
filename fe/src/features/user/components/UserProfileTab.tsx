import { useState, useEffect } from "react";
import { useAuth } from "../../../context/AuthContext";
import { Toast } from "../../../components/ui/toast/Toast";
import axios from "../../../api/axios";

interface BanInfo {
  isBanned: boolean;
  banReason?: string;
  banStartDate?: string;
  banEndDate?: string;
  banDuration?: string;
  evidenceUrl?: string;
}

interface UserProfile {
  displayName: string;
  gameId: string;
  avatar: string;
  showGameId: boolean;
  banInfo?: BanInfo;
}

export default function UserMetaTab() {
  const { user } = useAuth();

  const [showToast, setShowToast] = useState(false);
  const [toastMessage] = useState("");
  const [toastType] = useState<"success" | "error">("success");
  const [imageModal, setImageModal] = useState<{ isOpen: boolean; imageUrl: string }>(
    { isOpen: false, imageUrl: "" }
  );

  const [profile, setProfile] = useState<UserProfile>({
    displayName: user?.name || "Tên người dùng",
    gameId: "78942693298353",
    avatar: user?.avatar_url || "/images/user/owner.jpg",
    showGameId: true,
    banInfo: undefined,
  });

  // Fetch ban info
  const fetchBanInfo = async () => {
    if (!user?.id) return;
    try {
      const response = await axios.get(`/api/users/${user.id}/ban-status`);

      if (response.data && response.data.data) {
        const banData = response.data.data;

        // Kiểm tra xem có bị ban không
        let isCurrentlyBanned = false;

        if (banData.status === 'APPROVED') {
          if (!banData.expireDate) {
            // Permanent ban
            isCurrentlyBanned = true;
          } else {
            const expireDate = new Date(banData.expireDate);
            const now = new Date();
            isCurrentlyBanned = expireDate > now;
          }
        }

        const newBanInfo = {
          isBanned: isCurrentlyBanned,
          banReason: banData.description || banData.reason,
          banStartDate: banData.createdDate || banData.startDate,
          banEndDate: banData.expireDate || banData.endDate,
          banDuration: banData.banDurationText || banData.duration,
          evidenceUrl: banData.evidenceUrl
        };

        setProfile(prev => ({
          ...prev,
          banInfo: newBanInfo
        }));
      } else {
        setProfile(prev => ({
          ...prev,
          banInfo: { isBanned: false }
        }));
      }
    } catch (error: any) {
      setProfile(prev => ({
        ...prev,
        banInfo: { isBanned: false }
      }));
    }
  };

  // Nếu không có user, redirect về trang login
  useEffect(() => {
    if (!user) {
      window.location.href = "/login";
      return;
    }
  }, [user]);

  useEffect(() => {
    // Chỉ fetch ban info khi có user ID
    if (user?.id) {
      fetchBanInfo();
    }
  }, [user?.id]);

  return (
    <div className="p-6 bg-brand-surface border border-theme rounded-theme shadow-theme-md transition-shadow duration-300 space-y-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xl font-bold text-brand-text-main">Hiển thị Profile</h2>
        {profile.banInfo?.isBanned ? (
          <span className="px-2 py-1 rounded-theme bg-red-500/15 border border-red-400/40 text-red-200 text-[11px] font-semibold uppercase tracking-wide">
            Đang bị báo cáo
          </span>
        ) : (
          <span className="px-2 py-1 rounded-theme bg-green-500/15 border border-green-400/30 text-green-200 text-[11px] font-semibold uppercase tracking-wide">
            Sẵn sàng
          </span>
        )}
      </div>

      {/* Avatar */}
      <div className="flex flex-col items-center gap-3">
        <div className="relative w-28 h-28 overflow-hidden border-2 border-theme rounded-full flex items-center justify-center bg-brand-surface-soft/60">
          <img
            src={profile.avatar}
            alt="user"
            className="w-full h-full object-cover"
            style={{ objectPosition: 'center' }}
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              target.onerror = null;
              target.src = "/images/user/owner.jpg";
            }}
          />
          <div className="absolute inset-0 rounded-full border border-brand-accent/30 pointer-events-none" />
        </div>
      </div>

      {/* Form */}
      <div className="space-y-5">
        {/* Display Name */}
        <div className="space-y-2">
          <label className="block text-[11px] uppercase font-semibold tracking-wide text-brand-text-muted">
            Tên hiển thị
          </label>
          <input
            type="text"
            name="displayName"
            value={profile.displayName}
            readOnly
            className="w-full input-theme text-base font-medium text-brand-text-main cursor-not-allowed"
          />
        </div>

        {/* Tournament Participation Status */}
        <div className="space-y-2">
          <label className="block text-[11px] uppercase font-semibold tracking-wide text-brand-text-muted">
            Trạng thái tham gia giải đấu
          </label>
          <div
            className={`px-3 py-3 border border-theme backdrop-blur-xl rounded-theme relative ${profile.banInfo?.isBanned
              ? 'border-error-400/40 bg-error-500/10'
              : 'border-success-400/30 bg-success-500/10'
              }`}
          >
            <div className="flex items-center gap-2 mb-2">
              {profile.banInfo?.isBanned ? (
                <>
                  <div className="w-2.5 h-2.5 bg-red-400 rounded-full animate-pulse" />
                  <p className="text-sm font-semibold text-red-200">
                    Đang bị báo cáo vi phạm
                  </p>
                </>
              ) : (
                <>
                  <div className="w-2.5 h-2.5 bg-green-400 rounded-full animate-pulse" />
                  <p className="text-sm font-semibold text-green-100">
                    Sẵn sàng
                  </p>
                </>
              )}
            </div>

            {profile.banInfo?.isBanned ? (
              <div className="space-y-2 text-sm text-brand-text-main">
                {profile.banInfo.banReason && (
                  <div className="flex gap-1">
                    <span className="text-brand-text-muted">Lý do:</span>
                    <span className="text-red-200 font-medium">{profile.banInfo.banReason}</span>
                  </div>
                )}
                {profile.banInfo.banStartDate && (
                  <div className="flex gap-1">
                    <span className="text-brand-text-muted">Thời gian cấm:</span>
                    <span>
                      {new Date(profile.banInfo.banStartDate).toLocaleDateString('vi-VN')}
                    </span>
                  </div>
                )}
                {profile.banInfo.banEndDate && (
                  <div className="flex gap-1">
                    <span className="text-brand-text-muted">Hết hạn cấm:</span>
                    <span className="text-yellow-200 font-medium">
                      {new Date(profile.banInfo.banEndDate).toLocaleDateString('vi-VN')}
                    </span>
                  </div>
                )}
                {profile.banInfo.banDuration && (
                  <div className="flex gap-1">
                    <span className="text-brand-text-muted">Thời hạn:</span>
                    <span>{profile.banInfo.banDuration}</span>
                  </div>
                )}
                {profile.banInfo.evidenceUrl && (
                  <div className="flex items-center gap-2">
                    <span className="text-brand-text-muted">Bằng chứng:</span>
                    <button
                      onClick={() => setImageModal({ isOpen: true, imageUrl: profile.banInfo!.evidenceUrl! })}
                      className="text-brand-accent hover:text-brand-text-main underline text-sm font-semibold transition-colors"
                    >
                      Xem ảnh
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-brand-text-muted">
                Bạn có thể tham gia vào các giải đấu
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Toast Notification */}
      {showToast && (
        <Toast
          message={toastMessage}
          type={toastType}
          onClose={() => setShowToast(false)}
        />
      )}

      {/* Image Modal */}
      {imageModal.isOpen && (
        <div
          className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
          onClick={() => setImageModal({ isOpen: false, imageUrl: "" })}
        >
          <div className="relative max-w-md w-full">
            <button
              onClick={() => setImageModal({ isOpen: false, imageUrl: "" })}
              className="absolute -top-3 -right-3 bg-red-500 hover:bg-red-600 text-white rounded-full w-8 h-8 flex items-center justify-center font-bold text-xl shadow-lg z-10"
            >
              ×
            </button>
            <img
              src={imageModal.imageUrl}
              alt="Bằng chứng"
              className="w-full h-auto max-h-[60vh] object-contain rounded-lg border-2 border-theme/60 bg-brand-surface"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}
    </div>
  );
}
