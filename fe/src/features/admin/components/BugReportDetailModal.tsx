import { useState } from 'react';
import adminService from '../services/adminService';

interface BugReportDTO {
    id: number;
    title: string;
    content: string;
    imageUrl: string | null;
    createdAt: string;
    createdBy: number;
    isResponded?: boolean;
    responseContent?: string | null;
    respondedAt?: string | null;
}

interface BugReportDetailModalProps {
    report: BugReportDTO;
    userName: string;
    onClose: () => void;
}

export default function BugReportDetailModal({ report, userName, onClose }: BugReportDetailModalProps) {
    const [showResponseModal, setShowResponseModal] = useState(false);
    const [responseText, setResponseText] = useState('');
    const [sending, setSending] = useState(false);

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('vi-VN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const handleSendResponse = async () => {
        if (!responseText.trim()) {
            alert('Vui lòng nhập nội dung phản hồi');
            return;
        }

        try {
            setSending(true);
            const success = await adminService.sendBugReportResponse(
                report.id,
                responseText,
                report.createdBy
            );

            if (success) {
                setShowResponseModal(false);
                setResponseText('');
                onClose();
            }
        } catch (err) {
            console.error('Error sending response:', err);
        } finally {
            setSending(false);
        }
    };

    const handleClose = () => {
        setShowResponseModal(false);
        setResponseText('');
        onClose();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="bg-white rounded-lg shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
                <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <h2 className="text-xl font-bold text-gray-900">Chi tiết Bug Report</h2>
                        {report.isResponded && (
                            <span className="px-3 py-1 bg-green-100 text-green-800 text-xs font-medium rounded-full">
                                Đã phản hồi
                            </span>
                        )}
                    </div>
                    <button
                        onClick={handleClose}
                        className="text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-full p-1 transition"
                    >
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <div className="p-6 space-y-6">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Tiêu đề</label>
                        <div className="text-lg font-semibold text-gray-900">{report.title}</div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Nội dung</label>
                        <div className="text-gray-700 whitespace-pre-wrap bg-gray-50 p-4 rounded-lg">
                            {report.content}
                        </div>
                    </div>

                    {report.imageUrl && (
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Hình ảnh</label>
                            <img
                                src={report.imageUrl}
                                alt="Bug screenshot"
                                className="w-full rounded-lg border border-gray-200"
                            />
                        </div>
                    )}

                    <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-200">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Người gửi</label>
                            <div className="text-gray-900">{userName}</div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Thời gian gửi</label>
                            <div className="text-gray-900">{formatDate(report.createdAt)}</div>
                        </div>
                    </div>

                    {/* Hiển thị thông tin phản hồi nếu đã phản hồi */}
                    {report.isResponded && report.responseContent && (
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                            <div className="flex items-start gap-3">
                                <svg className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <div className="flex-1">
                                    <div className="flex items-center justify-between mb-2">
                                        <h3 className="text-sm font-semibold text-blue-900">Nội dung đã phản hồi</h3>
                                        {report.respondedAt && (
                                            <span className="text-xs text-blue-700">
                                                {formatDate(report.respondedAt)}
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-sm text-blue-800 whitespace-pre-wrap">
                                        {report.responseContent}
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="pt-4 border-t border-gray-200">
                        {!showResponseModal ? (
                            <button
                                onClick={() => setShowResponseModal(true)}
                                disabled={report.isResponded}
                                className={`w-full py-3 px-4 rounded-lg transition font-medium ${
                                    report.isResponded
                                        ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                        : 'bg-green-600 text-white hover:bg-green-700'
                                }`}
                            >
                                {report.isResponded ? 'Đã phản hồi' : 'Phản hồi qua Email'}
                            </button>
                        ) : (
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Nhập nội dung phản hồi
                                    </label>
                                    <div className="text-xs text-gray-500 mb-2">
                                        Email sẽ được gửi đến: <span className="font-medium">{userName}</span>
                                    </div>
                                </div>
                                <textarea
                                    value={responseText}
                                    onChange={(e) => setResponseText(e.target.value)}
                                    placeholder="Nhập nội dung phản hồi sẽ được gửi qua email..."
                                    rows={6}
                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                                />
                                <div className="flex gap-3">
                                    <button
                                        onClick={handleSendResponse}
                                        disabled={sending || !responseText.trim()}
                                        className="flex-1 flex items-center justify-center gap-2 bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 transition font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                        </svg>
                                        {sending ? 'Đang gửi email...' : 'Gửi Email'}
                                    </button>
                                    <button
                                        onClick={() => {
                                            setShowResponseModal(false);
                                            setResponseText('');
                                        }}
                                        disabled={sending}
                                        className="px-6 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition font-medium disabled:opacity-50"
                                    >
                                        Hủy
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}