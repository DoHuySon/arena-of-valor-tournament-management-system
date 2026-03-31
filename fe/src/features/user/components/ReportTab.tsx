import React, { useState } from 'react';
import userService from '../services/userService';
import { useAuth } from '../../../context/AuthContext';
import { toast } from 'react-toastify';

interface BugReportFormData {
    title: string;
    content: string;
    imageUrl: string | null;
    createdBy: number | null;
}

export default function BugReportForm() {
    const { user } = useAuth();
    const [formData, setFormData] = useState<BugReportFormData>({
        title: '',
        content: '',
        imageUrl: null,
        createdBy: null
    });
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [showSuccessModal, setShowSuccessModal] = useState(false);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            if (file.size > 5 * 1024 * 1024) {
                alert('Kích thước file không được vượt quá 5MB');
                return;
            }

            if (!file.type.startsWith('image/')) {
                alert('Vui lòng chọn file ảnh');
                return;
            }

            setImageFile(file);

            const reader = new FileReader();
            reader.onloadend = () => {
                setImagePreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const removeImage = () => {
        setImageFile(null);
        setImagePreview(null);
        setFormData(prev => ({ ...prev, imageUrl: null }));
    };

    const handleSubmit = async () => {
        // ✅ FIX: Kiểm tra user null trước
        if (!user || !user.id) {
            toast.error('Vui lòng đăng nhập để gửi báo cáo');
            return;
        }

        if (!formData.title.trim()) {
            alert('Vui lòng nhập tiêu đề');
            return;
        }

        if (!formData.content.trim()) {
            alert('Vui lòng nhập nội dung báo cáo');
            return;
        }

        try {
            setIsSubmitting(true);

            let uploadedImageUrl = null;
            if (imageFile) {
                setIsUploading(true);
                uploadedImageUrl = await userService.uploadImage(
                    imageFile,
                    (progress) => setUploadProgress(progress)
                );
                setIsUploading(false);
            }

            await userService.createBugReport({
                title: formData.title,
                content: formData.content,
                imageUrl: uploadedImageUrl,
                createdBy: Number(user.id)
            });

            // Reset form
            setFormData({
                title: '',
                content: '',
                imageUrl: null,
                createdBy: null
            });
            setImageFile(null);
            setImagePreview(null);
            setUploadProgress(0);

            setShowSuccessModal(true);
        } catch (err) {
            // Error đã được xử lý trong service
        } finally {
            setIsSubmitting(false);
            setIsUploading(false);
            setUploadProgress(0);
        }
    };

    const handleReset = () => {
        setFormData({
            title: '',
            content: '',
            imageUrl: null,
            createdBy: null
        });
        setImageFile(null);
        setImagePreview(null);
    };

    const closeSuccessModal = () => {
        setShowSuccessModal(false);
    };

    if (!user) {
        return (
            <div className="p-6 bg-brand-surface border border-theme rounded-theme shadow-theme-md">
                <div className="max-w-4xl mx-auto">
                    <div className="rounded-theme border border-theme bg-brand-surface-soft backdrop-blur-sm shadow-theme p-8 text-center">
                        <svg className="w-16 h-16 text-brand-accent mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                        </svg>
                        <h3 className="text-xl font-bold text-brand-text-main mb-2">
                            Vui lòng đăng nhập
                        </h3>
                        <p className="text-brand-text-muted">
                            Bạn cần đăng nhập để gửi báo cáo lỗi
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="p-6 bg-brand-surface border border-theme rounded-theme shadow-theme-md">
            <div className="max-w-4xl mx-auto space-y-7">

                <div className="rounded-theme border border-theme bg-brand-surface-soft backdrop-blur-md shadow-theme">
                    <div className="p-7 space-y-5">
                        <div>
                            <label htmlFor="title" className="block text-sm font-semibold text-brand-text-main mb-2 block">
                                Tiêu đề lỗi <span className="text-error-500">*</span>
                            </label>
                            <input
                                type="text"
                                id="title"
                                name="title"
                                value={formData.title}
                                onChange={handleInputChange}
                                placeholder="Ví dụ: Lỗi đăng nhập không hiện thông báo"
                                className="w-full input-theme focus:ring-2 focus:ring-brand-accent focus:border-brand-accent transition-all duration-200"
                            />
                        </div>
                        <div>
                            <label htmlFor="content" className="block text-sm font-semibold text-brand-text-main mb-2">
                                Mô tả chi tiết <span className="text-error-500">*</span>
                            </label>
                            <textarea
                                id="content"
                                name="content"
                                value={formData.content}
                                onChange={handleInputChange}
                                placeholder="Mô tả chi tiết lỗi bạn gặp phải..."
                                rows={4}
                                className="w-full input-theme focus:ring-2 focus:ring-brand-accent focus:border-brand-accent transition-all duration-200 resize-none"
                            />
                            <p className="text-sm text-brand-text-muted mt-2">
                                Mô tả càng chi tiết sẽ giúp chúng tôi xử lý lỗi nhanh hơn
                            </p>
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-brand-text-main mb-3">
                                Ảnh minh họa (tùy chọn)
                            </label>

                            {!imagePreview ? (
                                <div className="border-2 border-dashed border-theme rounded-theme p-10 text-center hover:border-brand-accent bg-brand-surface-soft backdrop-blur-md transition cursor-pointer">
                                    <input type="file" id="image-upload" accept="image/*" onChange={handleImageChange} className="hidden" />
                                    <label htmlFor="image-upload" className="cursor-pointer flex flex-col items-center">
                                        <svg className="w-14 h-14 text-brand-accent mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/>
                                        </svg>
                                        <span className="text-brand-text-main font-semibold text-lg">Nhấp để chọn ảnh</span>
                                        <span className="text-sm text-brand-text-muted mt-1">PNG, JPG, GIF (tối đa 5MB)</span>
                                    </label>
                                </div>
                            ) : (
                                <div className="relative rounded-theme overflow-hidden border border-theme bg-brand-surface-soft backdrop-blur-md shadow-theme">
                                    <img src={imagePreview} alt="Preview" className="w-full h-auto" />
                                    <button
                                        type="button"
                                        onClick={removeImage}
                                        className="absolute top-3 right-3 bg-error-600/90 text-white rounded-full p-2.5 hover:bg-error-700 backdrop-blur-sm transition shadow-xl"
                                    >
                                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12"/>
                                        </svg>
                                    </button>
                                </div>
                            )}
                        </div>
                        <div className="bg-brand-surface-soft border border-theme rounded-theme p-5 backdrop-blur-md">
                            <div className="flex gap-4">
                                <svg className="w-6 h-6 text-brand-accent flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                                </svg>
                                <div>
                                    <p className="font-bold text-brand-text-main mb-2">Lưu ý:</p>
                                    <ul className="list-disc list-inside space-y-1.5 text-brand-text-muted text-sm leading-relaxed">
                                        <li>Báo cáo của bạn sẽ được xem xét và xử lý trong thời gian sớm nhất</li>
                                        <li>Chúng tôi có thể liên hệ với bạn qua email để hỏi thêm thông tin</li>
                                        <li>Không chia sẻ thông tin cá nhân nhạy cảm trong báo cáo</li>
                                    </ul>
                                </div>
                            </div>
                        </div>

                        <div className="flex gap-2 pt-2">
                            <button
                                onClick={handleSubmit}
                                disabled={isSubmitting || isUploading}
                                className="flex-1 btn-primary-theme py-3.5 rounded-theme font-bold transition disabled:opacity-50 shadow-lg"
                            >
                                {isUploading ? `Đang tải ảnh... ${uploadProgress}%` : isSubmitting ? 'Đang gửi...' : 'Gửi báo cáo'}
                                {(isUploading || isSubmitting) && (
                                    <svg className="animate-spin inline ml-3 h-5 w-5" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
                                    </svg>
                                )}
                            </button>
                            <button
                                onClick={handleReset}
                                disabled={isSubmitting || isUploading}
                                className="px-8 py-3.5 btn-outline-theme font-semibold transition"
                            >
                                Làm mới
                            </button>
                        </div>
                    </div>
                </div>

                {/* Tips Card */}
                <div className="rounded-theme border border-theme bg-brand-surface-soft backdrop-blur-md shadow-theme p-7">
                    <h3 className="text-lg font-bold text-brand-text-main mb-5">Mẹo viết báo cáo lỗi hiệu quả:</h3>
                    <div className="space-y-4 text-brand-text-muted">
                        {["Tiêu đề rõ ràng: Tóm tắt ngắn gọn vấn đề trong 1 câu",
                            "Các bước tái hiện: Mô tả chi tiết từng bước để phát sinh lỗi",
                            "Kết quả mong đợi: Điều bạn nghĩ nên xảy ra",
                            "Kết quả thực tế: Điều thực tế xảy ra",
                            "Ảnh chụp màn hình: Giúp chúng tôi hiểu rõ vấn đề nhanh hơn"].map((tip, i) => (
                            <div key={i} className="flex gap-4">
                                <span className="font-bold text-brand-accent text-lg">{i + 1}.</span>
                                <p className="leading-relaxed"><strong>{tip.split(':')[0]}:</strong>{tip.split(':')[1]}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
            {/* Success Modal – nền ngoài trong suốt hoàn toàn */}
            {showSuccessModal && (
                <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                    <div className="bg-brand-surface backdrop-blur-xl border border-theme rounded-theme shadow-2xl max-w-md w-full p-8 text-center animate-in fade-in zoom-in duration-300">
                        <div className="w-20 h-20 bg-success-500/20 rounded-full flex items-center justify-center mx-auto mb-5">
                            <svg className="w-12 h-12 text-success-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7"/>
                            </svg>
                        </div>
                        <h3 className="text-2xl font-bold text-brand-text-main mb-3">
                            Gửi báo cáo thành công!
                        </h3>
                        <p className="text-brand-text-muted mb-8">
                            Cảm ơn bạn đã đóng góp. Chúng tôi sẽ xử lý sớm nhất có thể.
                        </p>
                        <button
                            onClick={closeSuccessModal}
                            className="w-full btn-primary-theme py-3.5 rounded-theme font-bold transition shadow-lg"
                        >
                            Đóng
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}