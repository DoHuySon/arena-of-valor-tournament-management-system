import React from "react";
import { BsTrophy, BsPeople, BsCalendar, BsLink45Deg } from "react-icons/bs";
import { toast } from "react-toastify";

type CardTournamentProps = {
  id: number;
  image?: string;
  name: string;
  current: number;
  max: number;
  organizationUnit: string;
  timeLeft: string;
  dateRange: string;
  totalPrize: number;
  registrationFee?: number;
  status?: 'UPCOMING' | 'REGISTRATION_OPEN' | 'REGISTRATION_CLOSE' | 'ONGOING' | 'FINISHED';
  onView?: (id: number) => void;
  onRegister?: (id: number) => void;
};

const CardTournament: React.FC<CardTournamentProps> = ({
  id,
  image,
  name,
  current,
  max,
  organizationUnit,
  dateRange,
  totalPrize,
  registrationFee = 0,
  status,
  onView,
  onRegister : _onRegister,
}) => {
  const formatPrize = (value: number) => {
    if (value >= 1_000_000_000) {
      const billions = value / 1_000_000_000;
      const display = Number.isInteger(billions) ? billions.toFixed(0) : billions.toFixed(1);
      return `${display} tỷ`;
    }
    if (value >= 1_000_000) {
      const millions = value / 1_000_000;
      const display = Number.isInteger(millions) ? millions.toFixed(0) : millions.toFixed(1);
      return `${display} triệu`;
    }
    return Number(value).toLocaleString("vi-VN");
  };

  // Status badge configuration - theme-aware
  const getStatusBadge = () => {
    switch (status) {
      case 'ONGOING':
        return {
          text: 'LIVE',
          bg: 'bg-red-500',
          textColor: 'text-white',
          pulse: true,
        };
      case 'REGISTRATION_OPEN':
        return {
          text: 'ĐĂNG KÝ NGAY',
          bg: 'bg-green-500',
          textColor: 'text-white',
          pulse: false,
        };
      case 'UPCOMING':
        return {
          text: 'SẮP MỞ ĐĂNG KÝ',
          bg: 'bg-orange-500',
          textColor: 'text-white',
          pulse: false,
        };
      case 'REGISTRATION_CLOSE':
        return {
          text: 'ĐÃ ĐÓNG ĐĂNG KÝ',
          bg: 'bg-gray-500',
          textColor: 'text-white',
          pulse: false,
        };
      case 'FINISHED':
        return {
          text: 'ĐÃ KẾT THÚC',
          bg: 'bg-gray-600',
          textColor: 'text-white',
          pulse: false,
        };
      default:
        return null;
    }
  };

  const statusBadge = getStatusBadge();

  const handleCopyLink = (e: React.MouseEvent) => {
    e.stopPropagation();
    const tournamentUrl = `${window.location.origin}/tournaments/${id}`;
    navigator.clipboard.writeText(tournamentUrl).then(() => {
      toast.success("Đã sao chép liên kết giải đấu!");
    }).catch(() => {
      toast.error("Không thể sao chép liên kết!");
    });
  };

  const handleAction = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onView) {
      onView(id);
    }
  };

  return (
    <div
      className="group relative w-full max-w-none bg-brand-surface/90 backdrop-blur-xl rounded-theme border-theme border-brand-border-subtle overflow-hidden cursor-pointer transition-all duration-300 hover:shadow-[0_0_30px_var(--color-brand-glow)] hover:scale-[1.02] hover:border-brand-accent/60"
      onClick={() => onView && onView(id)}
    >
      {/* Image Section - Full Width */}
      <div className="relative w-full h-40 overflow-hidden">
        {image ? (
          <img
            src={image}
            alt={name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-brand-surface-soft to-brand-bg-main flex items-center justify-center">
            <BsTrophy className="w-16 h-16 text-brand-accent/40" />
          </div>
        )}

        {/* Overlay Gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-brand-bg-main via-transparent to-transparent" />

        {/* Status Badge - Top Left */}
        {statusBadge && (
          <div className="absolute top-2 left-2 z-10">
            <div className={`${statusBadge.bg} ${statusBadge.textColor} px-2 py-1 rounded-theme text-[10px] font-bold uppercase tracking-wide shadow-theme-sm ${statusBadge.pulse ? 'animate-pulse' : ''}`}>
              {statusBadge.text}
            </div>
          </div>
        )}

        {/* Tags - Top Right */}
        <div className="absolute top-2 right-2 z-10 flex flex-col gap-1 items-end">
          <div className="bg-brand-accent text-white px-2 py-1 rounded-theme text-[10px] font-semibold uppercase tracking-wide shadow-theme-sm">
            {organizationUnit}
          </div>
          {registrationFee === 0 && (
            <div className="bg-green-500 text-white px-2 py-0.5 rounded-theme text-[10px] font-semibold uppercase tracking-wide shadow-theme-sm">
              MIỄN PHÍ
            </div>
          )}
        </div>
      </div>

      {/* Content Section */}
      <div className="p-3 space-y-2.5">
        {/* Event Name - Large and Bold */}
        <h4 className="text-base font-bold text-brand-text-main line-clamp-2 leading-tight">
          {name}
        </h4>

        {/* Quick stats row */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-brand-accent/15 flex items-center justify-center flex-shrink-0">
              <BsTrophy className="w-4 h-4 text-brand-accent" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] text-brand-text-muted uppercase tracking-wide">Giải thưởng</div>
              <div className="text-sm font-bold text-brand-accent truncate">
                {formatPrize(totalPrize)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-brand-accent/15 flex items-center justify-center flex-shrink-0">
              <BsPeople className="w-4 h-4 text-brand-accent" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] text-brand-text-muted uppercase tracking-wide">Đội tham dự</div>
              <div className="text-sm font-bold text-brand-accent truncate">
                {current}/{max}
              </div>
            </div>
          </div>
        </div>

        {/* Date Range */}
        <div className="flex items-center gap-1.5 text-[10px] text-brand-text-muted">
          <BsCalendar className="w-3.5 h-3.5 flex-shrink-0" />
          <span className="truncate">{dateRange}</span>
        </div>

        {/* Action Button */}
        <button
          onClick={handleAction}
          className="w-full py-2.5 px-3 rounded-theme font-bold text-xs uppercase tracking-wide transition-all duration-200 btn-outline-theme hover:bg-brand-accent-soft"
        >
          XEM CHI TIẾT
        </button>

        {/* Copy Link Button - Bottom Right */}
        <button
          onClick={handleCopyLink}
          className="absolute bottom-3 right-3 p-1.5 bg-brand-surface-soft/80 hover:bg-brand-accent-soft backdrop-blur-sm rounded-theme transition-all z-10 border border-brand-border-subtle/40 opacity-0 group-hover:opacity-100"
          title="Sao chép liên kết"
        >
          <BsLink45Deg className="w-3.5 h-3.5 text-brand-text-main" />
        </button>
      </div>
    </div>
  );
};

export default CardTournament;
