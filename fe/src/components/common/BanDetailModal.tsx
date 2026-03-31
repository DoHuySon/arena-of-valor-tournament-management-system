// src/components/common/BanDetailModal.tsx
import React from 'react';

interface BanDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  banData: {
    banId?: number;
    reason?: string;
    duration?: string;
    expireDate?: string;
    tournamentLeaderName?: string;
    evidenceUrls?: string[];
  };
}

const BanDetailModal: React.FC<BanDetailModalProps> = ({ isOpen, onClose, banData }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="relative z-10 w-full max-w-2xl mx-4 bg-brand-surface border border-brand-border rounded-theme shadow-theme-xl max-h-[90vh] overflow-y-auto custom-scrollbar">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-brand-border-subtle p-6">
          <h3 className="text-xl font-bold text-brand-text-main flex items-center gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-red-500/20 border border-red-500/40">
              <svg className="h-5 w-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </span>
            Thông tin vi phạm
          </h3>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-brand-surface-soft transition-colors text-brand-text-muted hover:text-brand-text-main"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Ban Info */}
          <div className="bg-brand-surface-soft/50 border border-brand-border-subtle rounded-theme p-4 space-y-3">
            <div>
              <label className="text-xs font-medium text-brand-text-muted uppercase tracking-wider">
                Lý do vi phạm
              </label>
              <p className="mt-1 text-sm text-brand-text-main whitespace-pre-wrap">
                {banData.reason || 'Không có lý do'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-brand-text-muted uppercase tracking-wider">
                  Thời hạn cấm
                </label>
                <p className="mt-1 text-sm font-medium text-brand-text-main">
                  {banData.duration || 'Không xác định'}
                </p>
              </div>

              <div>
                <label className="text-xs font-medium text-brand-text-muted uppercase tracking-wider">
                  Hết hạn
                </label>
                <p className="mt-1 text-sm font-medium text-brand-text-main">
                  {banData.expireDate || 'Không xác định'}
                </p>
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-brand-text-muted uppercase tracking-wider">
                Người xử lý
              </label>
              <p className="mt-1 text-sm text-brand-text-main">
                {banData.tournamentLeaderName || 'Không xác định'}
              </p>
            </div>
          </div>

          {/* Evidence Images */}
          {banData.evidenceUrls && banData.evidenceUrls.length > 0 && (
            <div>
              <label className="text-xs font-medium text-brand-text-muted uppercase tracking-wider mb-3 block">
                Bằng chứng ({banData.evidenceUrls.length} ảnh)
              </label>
              <div className="grid grid-cols-2 gap-4">
                {banData.evidenceUrls.map((url, index) => (
                  <div 
                    key={index}
                    className="group relative aspect-video rounded-theme overflow-hidden border border-brand-border-subtle bg-brand-surface-soft"
                  >
                    <img
                      src={url}
                      alt={`Evidence ${index + 1}`}
                      className="h-full w-full object-cover transition-transform group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="absolute bottom-2 right-2 flex items-center gap-1 text-xs font-medium text-white bg-black/50 hover:bg-black/70 px-2 py-1 rounded-theme transition-colors"
                      >
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                        </svg>
                        Mở
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Warning message */}
          <div className="bg-red-500/10 border border-red-500/30 rounded-theme p-4">
            <div className="flex gap-3">
              <svg className="h-5 w-5 text-red-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <div className="text-sm text-red-300">
                <p className="font-medium mb-1">Bạn đã bị cấm tham gia giải đấu</p>
                <p className="text-xs text-red-400">
                  Trong thời gian bị cấm, bạn không thể đăng ký hoặc tham gia bất kỳ giải đấu nào do quản lý này tổ chức.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-brand-border-subtle p-6">
          <button
            onClick={onClose}
            className="btn-primary-theme w-full py-3 font-medium"
          >
            Đã hiểu
          </button>
        </div>
      </div>
    </div>
  );
};

export default BanDetailModal;
