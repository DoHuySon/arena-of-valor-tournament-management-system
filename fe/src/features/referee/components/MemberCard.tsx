import { MemberCheckIn } from "../../../api/refereeAPI";
import BlockIcon from "@mui/icons-material/Block";
import WarningIcon from "@mui/icons-material/Warning";
import ImageIcon from "@mui/icons-material/Image";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import {
  formatDate,
  translateGender,
  translatePosition,
  translateRole,
} from "../utils/formatters";

interface MemberCardProps {
  member: MemberCheckIn;
  onBanClick: (memberId: number, memberName: string) => void;
  onImageClick: (imageUrl: string, title: string) => void;
}

export const MemberCard: React.FC<MemberCardProps> = ({
  member,
  onBanClick,
  onImageClick,
}) => {
  const isActiveBan = member.banStatus === 'ACTIVE';

  return (
    <div
      className={`rounded-theme p-4 border-2 transition-all relative shadow-theme-md hover:shadow-theme-lg ${
        isActiveBan
          ? "bg-gray-500/20 border-red-500 opacity-60 grayscale"
          : "bg-gradient-to-br from-brand-surface to-brand-surface-soft border-brand-border hover:border-brand-accent"
      }`}
    >
      {/* Overlay X khi bị ban ACTIVE */}
      {isActiveBan && (
        <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
          <svg className="w-32 h-32 text-red-500 opacity-40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </div>
      )}
      
      <div className="space-y-3 relative z-0">
        {/* Top Section: All Info Horizontal */}
        <div className="flex items-start gap-3">
          {/* Avatar */}
          {member.userAvatar ? (
            <div className="relative flex-shrink-0">
              <img
                src={member.userAvatar}
                alt={member.realName}
                className="w-16 h-16 rounded-full object-cover border-4 border-brand-accent shadow-theme-lg ring-2 ring-brand-accent/20"
              />
              {isActiveBan && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <BlockIcon className="text-red-600 text-4xl drop-shadow-lg" />
                </div>
              )}
            </div>
          ) : (
            <div className="relative w-16 h-16 flex-shrink-0 rounded-full bg-gradient-to-br from-brand-accent to-purple-600 flex items-center justify-center text-white font-bold text-2xl shadow-theme-lg">
              {member.realName.charAt(0)}
              {isActiveBan && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <BlockIcon className="text-red-600 text-4xl drop-shadow-lg" />
                </div>
              )}
            </div>
          )}

          {/* Member Info Grid - Horizontal */}
          <div className="flex-1 grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <p className="text-brand-text-muted text-[11px] font-medium">Tên</p>
              <p className="text-brand-text-main font-bold text-sm flex items-center gap-1">
                {member.realName}
              </p>
              <p className="text-brand-text-muted text-[11px] italic">{member.inGameName}</p>
            </div>
            <div>
              <p className="text-brand-text-muted text-[11px] font-medium">Vị trí</p>
              <p className="text-brand-text-main font-bold text-sm">{translatePosition(member.position)}</p>
            </div>
            <div>
              <p className="text-brand-text-muted text-[11px] font-medium">Vai trò</p>
              <p className="text-brand-text-main font-bold text-sm">{translateRole(member.role)}</p>
            </div>
            <div>
              <p className="text-brand-text-muted text-[11px] font-medium">Email</p>
              <p className="text-brand-text-main font-semibold text-[11px] break-all">{member.email}</p>
            </div>
            <div>
              <p className="text-brand-text-muted text-[11px] font-medium">SĐT</p>
              <p className="text-brand-text-main font-bold text-sm">{member.phoneNumber || "N/A"}</p>
            </div>
            <div>
              <p className="text-brand-text-muted text-[11px] font-medium">Ngày sinh</p>
              <p className="text-brand-text-main font-bold text-sm">{formatDate(member.dateOfBirth)}</p>
            </div>
            <div>
              <p className="text-brand-text-muted text-[11px] font-medium">Giới tính</p>
              <p className="text-brand-text-main font-bold text-sm">{translateGender(member.gender)}</p>
            </div>
            {member.identityCard && (
              <div>
                <p className="text-brand-text-muted text-[11px] font-medium">CCCD</p>
                <p className="text-brand-text-main font-bold text-sm">{member.identityCard}</p>
                {member.identityCardIssueDate && (
                  <p className="text-brand-text-muted text-[10px]">Ngày cấp: {formatDate(member.identityCardIssueDate)}</p>
                )}
              </div>
            )}
          </div>

          {/* Report Status Display - Top Right */}
          {member.banStatus === 'ACTIVE' ? (
            <div className="flex-shrink-0 flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-red-600 to-red-500 text-white rounded-theme font-bold text-sm cursor-not-allowed shadow-theme-md">
              <BlockIcon style={{ fontSize: '16px' }} />
              <span>Đang cấm</span>
            </div>
          ) : member.reportStatus === 'ĐANG_CHỜ' ? (
            <div className="flex-shrink-0 flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-500 text-white rounded-theme font-bold text-sm cursor-not-allowed shadow-theme-md">
              <AccessTimeIcon style={{ fontSize: '16px' }} />
              <span>Đang chờ</span>
            </div>
          ) : (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onBanClick(member.userId, member.realName);
              }}
              className="flex-shrink-0 flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-yellow-600 to-yellow-500 hover:from-yellow-700 hover:to-yellow-600 text-white rounded-theme transition-all font-bold text-sm shadow-theme-md hover:shadow-theme-lg transform hover:scale-105"
            >
              <BlockIcon style={{ fontSize: '16px' }} />
              <span>Báo cáo</span>
            </button>
          )}
        </div>

        {/* Middle Section: 3 Images Horizontal - CCCD & Thẻ SV */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 mt-4 pt-4 border-t-2 border-brand-border">
          {/* CCCD Front */}
          <div>
            <p className="text-brand-text-muted mb-2 text-xs font-bold flex items-center gap-1">
              CCCD trước
              {!member.identityCardFrontImage && (
                <WarningIcon className="text-yellow-500" style={{ fontSize: '14px' }} />
              )}
            </p>
            {member.identityCardFrontImage ? (
              <img
                src={member.identityCardFrontImage}
                alt="CCCD mặt trước"
                className="w-full h-24 object-cover rounded-lg border-2 border-gray-200 dark:border-gray-600 cursor-pointer hover:border-brand-accent transition-colors bg-gray-50 dark:bg-gray-700"
                onClick={(e) => {
                  e.stopPropagation();
                  onImageClick(member.identityCardFrontImage!, "CCCD - Mặt trước");
                }}
              />
            ) : (
              <div className="w-full h-24 bg-gray-50 dark:bg-gray-700 rounded-lg border-2 border-dashed border-yellow-500/50 flex flex-col items-center justify-center">
                <ImageIcon style={{ fontSize: '16px' }} className="text-yellow-500" />
                <p className="text-yellow-400 text-[9px] font-semibold">Chưa có</p>
              </div>
            )}
          </div>

          {/* CCCD Back */}
          <div>
            <p className="text-brand-text-muted mb-2 text-xs font-bold flex items-center gap-1">
              CCCD sau
              {!member.identityCardBackImage && (
                <WarningIcon className="text-yellow-500" style={{ fontSize: '14px' }} />
              )}
            </p>
            {member.identityCardBackImage ? (
              <img
                src={member.identityCardBackImage}
                alt="CCCD mặt sau"
                className="w-full h-24 object-cover rounded-lg border-2 border-gray-200 dark:border-gray-600 cursor-pointer hover:border-brand-accent transition-colors bg-gray-50 dark:bg-gray-700"
                onClick={(e) => {
                  e.stopPropagation();
                  onImageClick(member.identityCardBackImage!, "CCCD - Mặt sau");
                }}
              />
            ) : (
              <div className="w-full h-24 bg-gray-50 dark:bg-gray-700 rounded-lg border-2 border-dashed border-yellow-500/50 flex flex-col items-center justify-center">
                <ImageIcon style={{ fontSize: '16px' }} className="text-yellow-500" />
                <p className="text-yellow-400 text-[9px] font-semibold">Chưa có</p>
              </div>
            )}
          </div>

          {/* Student Card */}
          <div>
            <p className="text-brand-text-muted mb-2 text-xs font-bold flex items-center gap-1">
              Thẻ sinh viên
              {!member.studentCardImage && (
                <WarningIcon className="text-yellow-500" style={{ fontSize: '14px' }} />
              )}
            </p>
            {member.studentCardImage ? (
              <img
                src={member.studentCardImage}
                alt="Thẻ sinh viên"
                className="w-full h-24 object-cover rounded-lg border-2 border-gray-200 dark:border-gray-600 cursor-pointer hover:border-brand-accent transition-colors bg-gray-50 dark:bg-gray-700"
                onClick={(e) => {
                  e.stopPropagation();
                  onImageClick(member.studentCardImage!, "Thẻ sinh viên");
                }}
              />
            ) : (
              <div className="w-full h-24 bg-gray-50 dark:bg-gray-700 rounded-lg border-2 border-dashed border-yellow-500/50 flex flex-col items-center justify-center">
                <ImageIcon style={{ fontSize: '16px' }} className="text-yellow-500" />
                <p className="text-yellow-400 text-[9px] font-semibold">Chưa có</p>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Section: Ban Info */}
        {member.isBanned && (
          <div className="bg-red-500/30 border-2 border-red-500 rounded-lg p-2.5">
            <p className="text-red-300 font-bold flex items-center gap-2 text-xs mb-1.5">
              <WarningIcon style={{ fontSize: '14px' }} />
              Đã bị báo cáo
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {member.banReason && (
                <div className="text-xs">
                  <span className="text-red-200 font-semibold">Lý do: </span>
                  <span className="text-white font-medium">{member.banReason}</span>
                </div>
              )}
              {member.banDuration && (
                <div className="text-xs">
                  <span className="text-red-200 font-semibold">Thời hạn: </span>
                  <span className="text-white">{member.banDuration}</span>
                </div>
              )}
              {member.banStartDate && (
                <div className="text-xs">
                  <span className="text-red-200 font-semibold">Từ: </span>
                  <span className="text-white">{formatDate(member.banStartDate)}</span>
                </div>
              )}
              {member.banEndDate && (
                <div className="text-xs">
                  <span className="text-red-200 font-semibold">Đến: </span>
                  <span className="text-yellow-300 font-bold">{formatDate(member.banEndDate)}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
