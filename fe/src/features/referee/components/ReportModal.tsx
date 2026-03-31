import React, { useState } from "react";
import { createReport, CreateReportRequest } from "../../../api/reportAPI";
import { toast } from "react-toastify";

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: number;
  userName: string;
  tournamentRegistrationId: number;
  matchId: number;
  onSuccess?: () => void;
}

export const ReportModal: React.FC<ReportModalProps> = ({
  isOpen,
  onClose,
  userId,
  userName,
  tournamentRegistrationId,
  matchId,
  onSuccess,
}) => {
  const [type, setType] = useState<"CHECK_IN" | "IN_MATCH">("IN_MATCH");
  const [reason, setReason] = useState("");
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setEvidenceFile(e.target.files[0]);
    }
  };

  const handleSubmit = async () => {
    if (!reason.trim()) {
      toast.error("Vui lòng nhập lý do báo cáo");
      return;
    }

    setSubmitting(true);
    try {
      const request: CreateReportRequest = {
        userId,
        tournamentRegistrationId,
        matchId,
        type,
        reason: reason.trim(),
      };

      await createReport(request, evidenceFile || undefined);
      toast.success("Đã gửi báo cáo vi phạm thành công");
      onClose();
      setReason("");
      setEvidenceFile(null);
      if (onSuccess) onSuccess();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Không thể gửi báo cáo");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-lg w-full mx-4 max-h-[90vh] overflow-y-auto">
        <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">
          Báo cáo vi phạm
        </h2>

        <div className="mb-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Người chơi: <strong className="text-gray-900 dark:text-white">{userName}</strong>
          </p>
        </div>

        <div className="space-y-4">
          {/* Report Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Loại vi phạm <span className="text-red-500">*</span>
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as "CHECK_IN" | "IN_MATCH")}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            >
              <option value="IN_MATCH">Vi phạm trong trận</option>
              <option value="CHECK_IN">Vi phạm check-in</option>
            </select>
          </div>

          {/* Reason */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Lý do vi phạm <span className="text-red-500">*</span>
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              placeholder="Mô tả chi tiết hành vi vi phạm..."
            />
          </div>

          {/* Evidence File */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Bằng chứng (ảnh/video)
            </label>
            <input
              type="file"
              accept="image/*,video/*"
              onChange={handleFileChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            />
            {evidenceFile && (
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Đã chọn: {evidenceFile.name}
              </p>
            )}
          </div>

          {/* Warning */}
          <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
            <p className="text-sm text-yellow-800 dark:text-yellow-200">
              ⚠️ Báo cáo sẽ được gửi đến Tournament Leader để xem xét
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 mt-6">
          <button
            onClick={() => {
              onClose();
              setReason("");
              setEvidenceFile(null);
            }}
            disabled={submitting}
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 dark:border-gray-600 dark:hover:bg-gray-700"
          >
            Hủy
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className={`px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center gap-2 ${
              submitting ? "opacity-50 cursor-not-allowed" : ""
            }`}
          >
            {submitting && (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
            )}
            Gửi báo cáo
          </button>
        </div>
      </div>
    </div>
  );
};
