import { BsTrophy, BsArrowRight, BsCrosshair } from "react-icons/bs";

export default function TournamentsSection() {
  return (
    <div className="border-t border-theme pt-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <h2 className="font-header text-lg text-brand-text-main uppercase tracking-wider flex items-center gap-2">
            <BsTrophy className="text-brand-accent" /> Giải đấu & Cơ hội
          </h2>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Tournament Card */}
        <div className="relative group overflow-hidden bg-brand-surface-soft border border-theme hover:border-warning-500/50 rounded-2xl p-4 transition-all hover:-translate-y-1 cursor-pointer">
          <div className="absolute right-0 top-0 w-24 h-24 bg-warning-500/10 rounded-bl-full -mr-4 -mt-4 transition-transform group-hover:scale-110"></div>
          <div className="flex flex-col h-full relative z-10">
            <div className="flex justify-between items-start mb-3">
              <div className="w-10 h-10 rounded-lg bg-warning-500/20 flex items-center justify-center border border-warning-500/20">
                <BsTrophy className="text-warning-500 text-xl" />
              </div>
              <span className="text-warning-500 font-bold text-[10px] bg-warning-500/10 px-2 py-1 rounded border border-warning-500/20">
                10,000 QH
              </span>
            </div>
            <h3 className="font-bold text-brand-text-main truncate text-sm mb-1">AoV Student Cup S3</h3>
            <p className="text-xs text-brand-text-muted mb-3 flex-1 line-clamp-2">
              Giải đấu sinh viên toàn quốc. Đăng ký ngay để nhận vé tham dự vòng loại.
            </p>
            <div className="flex items-center justify-between mt-auto pt-3 border-t border-theme">
              <span className="text-[10px] text-brand-text-muted">Hạn chót: 3 ngày</span>
              <span className="text-brand-text-main text-xs font-bold flex items-center gap-1 group-hover:gap-2 transition-all">
                Chi tiết <BsArrowRight />
              </span>
            </div>
          </div>
        </div>

        {/* Featured Team Recruiting */}
        <div className="relative group overflow-hidden bg-brand-surface-soft border border-theme hover:border-success-500/50 rounded-2xl p-4 transition-all hover:-translate-y-1 cursor-pointer">
          <div className="absolute right-0 top-0 w-24 h-24 bg-success-500/10 rounded-bl-full -mr-4 -mt-4 transition-transform group-hover:scale-110"></div>
          <div className="flex flex-col h-full relative z-10">
            <div className="flex justify-between items-start mb-3">
              <div className="w-10 h-10 rounded-lg bg-success-500/20 flex items-center justify-center border border-success-500/20">
                <BsCrosshair className="text-success-500 text-xl" />
              </div>
              <span className="text-success-500 font-bold text-[10px] bg-success-500/10 px-2 py-1 rounded border border-success-500/20">
                Đội uy tín
              </span>
            </div>
            <h3 className="font-bold text-brand-text-main truncate text-sm mb-1">Team Flash tuyển Mid Lane</h3>
            <p className="text-xs text-brand-text-muted mb-3 flex-1 line-clamp-2">
              Top 3 ĐTDV 2023 • 8 giải vô địch • Đang tuyển cho AoV Championship
            </p>
            <div className="flex items-center justify-between mt-auto pt-3 border-t border-theme">
              <span className="text-[10px] text-brand-text-muted">Yêu cầu: Cao Thủ+</span>
              <span className="text-brand-text-main text-xs font-bold flex items-center gap-1 group-hover:gap-2 transition-all">
                Ứng tuyển <BsArrowRight />
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
