// src/features/user/pages/BanDetailPage.tsx
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

const BanDetailPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [banData, setBanData] = useState<any>(null);

  useEffect(() => {
    // Get ban data from URL params
    const reason = searchParams.get('reason');
    const duration = searchParams.get('duration');
    const expireDate = searchParams.get('expireDate');
    const tournamentLeaderName = searchParams.get('tournamentLeaderName');
    const evidenceUrls = searchParams.get('evidenceUrls');

    if (reason) {
      setBanData({
        reason,
        duration,
        expireDate,
        tournamentLeaderName,
        evidenceUrls: evidenceUrls ? JSON.parse(decodeURIComponent(evidenceUrls)) : []
      });
    }
  }, [searchParams]);

  if (!banData) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <p className="text-brand-text-muted">Không tìm thấy thông tin vi phạm</p>
          <button
            onClick={() => navigate('/user-profile')}
            className="btn-primary-theme mt-4 px-6 py-2"
          >
            Quay lại Profile
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-background py-4">
      <div className="container mx-auto px-4 max-w-5xl">
        {/* Header */}
        <div className="mb-3">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-1.5 text-sm text-brand-text-muted hover:text-brand-text-main transition-colors mb-2"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Quay lại
          </button>
          
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-red-500/20 border border-red-500/40">
              <svg className="h-5 w-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </span>
            <h1 className="text-xl font-bold text-brand-text-main">
              Thông tin vi phạm
            </h1>
          </div>
        </div>

        {/* Main Content Card */}
        <div className="bg-brand-surface border border-theme rounded-theme shadow-theme-lg overflow-hidden">
          {/* Warning Banner */}
          <div className="bg-red-500/10 border-b border-red-500/30 p-3">
            <div className="flex gap-2">
              <svg className="h-5 w-5 text-red-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <div>
                <p className="font-bold text-red-300 text-sm mb-0.5">Bạn đã bị cấm tham gia giải đấu</p>
                <p className="text-xs text-red-400">
                  Trong thời gian bị cấm, bạn không thể đăng ký hoặc tham gia bất kỳ giải đấu nào.
                </p>
              </div>
            </div>
          </div>

          {/* Ban Details */}
          <div className="p-4 space-y-3">
            {/* Reason */}
            <div className="bg-brand-surface-soft/50 border border-theme rounded-theme p-3">
              <label className="text-xs font-semibold text-brand-text-muted uppercase tracking-wider mb-1.5 block">
                Lý do vi phạm
              </label>
              <p className="text-sm text-brand-text-main whitespace-pre-wrap leading-relaxed">
                {banData.reason || 'Không có lý do'}
              </p>
            </div>

            {/* Duration & Expire Date */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="bg-brand-surface-soft/50 border border-theme rounded-theme p-3">
                <label className="text-xs font-semibold text-brand-text-muted uppercase tracking-wider mb-1.5 block">
                  Thời hạn cấm
                </label>
                <p className="text-base font-bold text-red-400">
                  {banData.duration || 'Không xác định'}
                </p>
              </div>

              <div className="bg-brand-surface-soft/50 border border-theme rounded-theme p-3">
                <label className="text-xs font-semibold text-brand-text-muted uppercase tracking-wider mb-1.5 block">
                  Hết hạn
                </label>
                <p className="text-base font-bold text-brand-text-main">
                  {banData.expireDate || 'Vĩnh viễn'}
                </p>
              </div>
            </div>

            {/* Tournament Leader */}
            <div className="bg-brand-surface-soft/50 border border-theme rounded-theme p-3">
              <label className="text-xs font-semibold text-brand-text-muted uppercase tracking-wider mb-1.5 block">
                Người xử lý
              </label>
              <p className="text-sm text-brand-text-main font-medium">
                {banData.tournamentLeaderName || 'Không xác định'}
              </p>
            </div>

            {/* Evidence Images */}
            {banData.evidenceUrls && banData.evidenceUrls.length > 0 && (
              <div>
                <label className="text-xs font-semibold text-brand-text-muted uppercase tracking-wider mb-2 block">
                  Bằng chứng ({banData.evidenceUrls.length} ảnh)
                </label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {banData.evidenceUrls.map((url: string, index: number) => (
                    <div 
                      key={index}
                      className="group relative aspect-video rounded-theme overflow-hidden border border-theme bg-brand-surface-soft shadow-theme-sm hover:shadow-theme-md transition-all"
                    >
                      <img
                        src={url}
                        alt={`Evidence ${index + 1}`}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="absolute bottom-1.5 right-1.5 flex items-center gap-1 text-xs font-medium text-white bg-black/60 hover:bg-black/80 px-2 py-1 rounded-theme backdrop-blur-sm transition-colors"
                        >
                          <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                          </svg>
                          Mở
                        </a>
                      </div>
                      <div className="absolute top-1.5 left-1.5 bg-black/50 text-white text-xs font-medium px-1.5 py-0.5 rounded-theme backdrop-blur-sm">
                        #{index + 1}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Additional Info Box */}
        <div className="mt-3 bg-brand-surface-soft/50 border border-theme rounded-theme p-3">
          <div className="flex gap-2">
            <svg className="h-4 w-4 text-brand-accent flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div className="text-xs text-brand-text-muted">
              <p className="font-medium text-brand-text-main mb-0.5">Thắc mắc về quyết định này?</p>
              <p>
                Nếu bạn cho rằng bạn bị cấm nhầm hoặc muốn khiếu nại, vui lòng liên hệ trực tiếp với ban tổ chức giải đấu.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BanDetailPage;
