import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import NotificationDropdown from "../../components/header/NotificationDropdown";
import { useAuth } from "../../context/AuthContext";
import { useTournamentHeader } from "../../context/TournamentHeaderContext";
import DropdownUser from "../../features/common/components/DropdownUser";
import SearchBox from "../../features/common/components/SearchBox";
import UnAuthButton from "../../features/common/components/UnAuthButton";

const UserHeader: React.FC = () => {
  const { user, loading } = useAuth();
  const { tournamentData } = useTournamentHeader();
  const [, setTick] = useState(0);
  const navigate = useNavigate();

  // Update countdown every second
  useEffect(() => {
    if (
      tournamentData?.status === "REGISTRATION_OPEN" &&
      tournamentData?.registrationCloseDate
    ) {
      const interval = setInterval(() => {
        setTick((prev) => prev + 1);
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [tournamentData?.status, tournamentData?.registrationCloseDate]);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-brand-border-subtle bg-brand-surface/90 backdrop-blur-xl shadow-theme-md">
      <div className="flex flex-nowrap items-center gap-3 px-4 py-3 md:px-8">
        {/* Left: Logo */}
        <Link to="/homepage" className="flex-shrink-0 transition-opacity hover:opacity-80">
          <img
            className="h-8"
            src="/images/logo/logo.png"
            alt="Arenium Logo"
          />
        </Link>

        {/* Center: Search Box (always visible) */}
        <div className="min-w-[180px] max-w-[280px] w-[280px]">
          <SearchBox />
        </div>

        {/* Tournament info bar (inline, wraps on small) */}
        <div className="flex flex-1 items-center justify-start overflow-hidden ml-3">
          {tournamentData && (
            <div className="flex flex-nowrap items-center justify-start gap-3 rounded-theme border-theme border-brand-border-subtle/40 bg-brand-surface-soft/60 backdrop-blur-sm px-4 py-2 shadow-theme-sm">
              {/* Status Badge */}
              <div className="flex items-center gap-2">
                {tournamentData.status === "UPCOMING" && (
                  <div className="w-2 h-2 animate-pulse rounded-full bg-yellow-400" />
                )}
                {tournamentData.status === "REGISTRATION_OPEN" && (
                  <div className="relative">
                    <div className="w-2 h-2 rounded-full bg-green-400" />
                    <div className="absolute inset-0 w-2 h-2 animate-ping rounded-full bg-green-400/40" />
                  </div>
                )}
                {tournamentData.status === "REGISTRATION_CLOSE" && (
                  <div className="w-2 h-2 rounded-full bg-orange-400" />
                )}
                {tournamentData.status === "ONGOING" && (
                  <div className="w-2 h-2 animate-pulse rounded-full bg-purple-400" />
                )}
                {tournamentData.status === "FINISHED" && (
                  <div className="w-2 h-2 rounded-full bg-gray-400" />
                )}

                <span className="animate-pulse text-xs font-bold uppercase tracking-wide text-brand-text-main whitespace-nowrap">
                  {tournamentData.status === "UPCOMING"
                    ? "Sắp mở đăng ký"
                    : tournamentData.status === "REGISTRATION_OPEN"
                      ? "Đang mở đăng ký"
                      : tournamentData.status === "REGISTRATION_CLOSE"
                        ? "Đã đóng đăng ký"
                        : tournamentData.status === "ONGOING"
                          ? "Đang thi đấu"
                          : tournamentData.status === "FINISHED"
                            ? "Đã kết thúc"
                            : "Đang mở"}
                </span>
              </div>

              {/* Countdown Timer - Only for REGISTRATION_OPEN */}
              {tournamentData.status === "REGISTRATION_OPEN" &&
                tournamentData.registrationCloseDate &&
                (() => {
                  const closeDate = new Date(
                    tournamentData.registrationCloseDate
                  );
                  const now = new Date();
                  const timeRemaining = closeDate.getTime() - now.getTime();

                  const daysLeft = Math.floor(
                    timeRemaining / (1000 * 60 * 60 * 24)
                  );
                  const hoursLeft = Math.floor(
                    (timeRemaining % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)
                  );
                  const minutesLeft = Math.floor(
                    (timeRemaining % (1000 * 60 * 60)) / (1000 * 60)
                  );
                  const secondsLeft = Math.floor(
                    (timeRemaining % (1000 * 60)) / 1000
                  );

                  if (timeRemaining <= 0) {
                    return (
                      <>
                        <div className="h-8 w-px bg-brand-border-subtle/60"></div>
                        <div className="text-center">
                          <p className="mb-0.5 text-[10px] text-red-400">
                            Đăng ký
                          </p>
                          <div className="text-sm font-bold text-red-300">
                            Hết hạn
                          </div>
                        </div>
                      </>
                    );
                  }

                  // Nếu còn < 1 ngày, hiển thị giờ:phút:giây
                  if (daysLeft < 1) {
                    return (
                      <>
                        <div className="h-8 w-px bg-brand-border-subtle/60"></div>
                        <div className="text-center">
                          <p className="mb-0.5 text-[10px] text-brand-text-muted">
                            Còn lại
                          </p>
                          <div className="animate-pulse text-sm font-bold leading-tight text-red-400">
                            {hoursLeft}h:
                            {minutesLeft.toString().padStart(2, "0")}m:
                            {secondsLeft.toString().padStart(2, "0")}s
                          </div>
                        </div>
                      </>
                    );
                  }

                  // Nếu còn >= 1 ngày, hiển thị số ngày
                  return (
                    <>
                      <div className="h-8 w-px bg-brand-border-subtle/60"></div>
                      <div className="text-center">
                        <p className="mb-0.5 text-[10px] text-brand-text-muted">
                          Còn lại
                        </p>
                        <div className="text-sm font-bold leading-tight text-brand-text-main">
                          {daysLeft} ngày
                        </div>
                      </div>
                    </>
                  );
                })()}

              {/* Team Count - Only for REGISTRATION_OPEN */}
              {tournamentData.status === "REGISTRATION_OPEN" && (
                <>
                  <div className="h-8 w-px bg-brand-border-subtle/60"></div>
                  <div className="text-center">
                    <p className="mb-0.5 text-[10px] text-brand-text-muted">
                      Đã đăng ký
                    </p>
                    <div className="text-sm font-bold leading-tight text-brand-text-main">
                      {tournamentData.registeredTeamsCount || 0} /{" "}
                      {tournamentData.numberOfTeam}
                    </div>
                  </div>
                </>
              )}

              {/* Registration Button - Chỉ hiển thị khi có thể đăng ký */}
              {tournamentData.status === "REGISTRATION_OPEN" &&
                tournamentData.onRegister &&
                !tournamentData.isRegistered &&
                !tournamentData.hasAcceptedInvitation &&
                !tournamentData.hasPendingInvitation &&
                (tournamentData.registeredTeamsCount || 0) < (tournamentData.maxTeams || tournamentData.numberOfTeam) && (
                  <>
                    <div className="h-8 w-px bg-brand-border-subtle/60"></div>
                    <div className="flex items-center gap-2">
                      <button
                        className="whitespace-nowrap rounded-theme border-theme px-5 py-2 text-xs font-bold uppercase tracking-wide transition-all duration-200 min-w-[140px] btn-primary-theme shadow-[0_0_10px_var(--color-brand-glow)] hover:scale-105"
                        onClick={() => tournamentData.onRegister!()}
                      >
                        <span className="flex items-center gap-1 whitespace-nowrap">
                          Bắt đầu đăng ký
                        </span>
                      </button>
                    </div>
                  </>
                )}
            </div>
          )}
        </div>

        {/* Right: Quick Results + User Dropdown */}
        <div className="flex shrink-0 items-center gap-3 justify-end ml-auto">
          <button
            onClick={() => navigate("/quick-matches")}
            className="btn-outline-theme hidden items-center gap-2 px-3 py-2 text-xs transition-all hover:bg-brand-accent-soft md:flex"
            title="Theo dõi kết quả trận đấu"
          >
            <span className="h-2 w-2 animate-pulse rounded-full bg-red-500"></span>
            <span>Theo dõi kết quả các trận đấu</span>
          </button>
          {loading ? (
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-border-subtle border-t-brand-accent"></div>
          ) : user ? (
            <>
              <div className="relative">
                <NotificationDropdown />
              </div>
              <DropdownUser />
            </>
          ) : (
            <UnAuthButton />
          )}
        </div>
      </div>
    </header>
  );
};

export default UserHeader;
