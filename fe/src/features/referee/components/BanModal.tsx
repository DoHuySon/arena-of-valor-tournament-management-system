import BlockIcon from "@mui/icons-material/Block";
import CloseIcon from "@mui/icons-material/Close";
import UploadIcon from "@mui/icons-material/Upload";
import { BanModalState } from "../types";

interface BanModalProps {
  banModal: BanModalState;
  onClose: () => void;
  onReasonChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSubmit: () => void;
}

export const BanModal: React.FC<BanModalProps> = ({
  banModal,
  onClose,
  onReasonChange,
  onFileChange,
  onSubmit,
}) => {
  if (!banModal.isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/80 z-[110] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div 
        className="bg-slate-800 rounded-xl p-6 max-w-md w-full border border-white/20"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-bold text-white flex items-center gap-2">
            <BlockIcon className="text-yellow-500" />
            Báo cáo vi phạm
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <CloseIcon />
          </button>
        </div>

        <p className="text-gray-300 mb-4">
          Bạn đang báo cáo: <span className="text-white font-semibold">{banModal.memberName}</span>
        </p>

        <div className="space-y-4">
          {/* Reason Input */}
          <div>
            <label className="block text-gray-300 text-sm font-semibold mb-2">
              Lý do báo cáo <span className="text-red-500">*</span>
            </label>
            <textarea
              value={banModal.reason}
              onChange={onReasonChange}
              placeholder="Mô tả chi tiết hành vi vi phạm..."
              className="w-full px-3 py-2 bg-slate-700 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-purple-500 resize-none"
              rows={4}
            />
          </div>

          {/* Evidence Upload */}
          <div>
            <label className="block text-gray-300 text-sm font-semibold mb-2">
              Bằng chứng <span className="text-red-500">*</span>
            </label>
            <label className="flex items-center justify-center gap-2 px-4 py-3 bg-slate-700 border-2 border-dashed border-white/20 rounded-lg cursor-pointer hover:border-purple-500 transition-all">
              <UploadIcon className="text-purple-400" />
              <span className="text-gray-300 text-sm">
                {banModal.evidenceFile?.name ?? "Tải lên hình ảnh bằng chứng"}
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={onFileChange}
                className="hidden"
              />
            </label>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 mt-6">
            <button
              onClick={onClose}
              disabled={banModal.submitting}
              className="flex-1 px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-all font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Hủy
            </button>
            <button
              onClick={onSubmit}
              disabled={banModal.submitting}
              className="flex-1 px-4 py-2 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg transition-all font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {banModal.submitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Đang gửi...</span>
                </>
              ) : (
                "Gửi báo cáo"
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
