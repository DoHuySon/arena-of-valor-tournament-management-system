import React, { useState } from "react";
import { createPortal } from "react-dom";
import { FiX, FiMail, FiUserPlus, FiLoader } from "react-icons/fi";

interface AddRefereeModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (email: string) => Promise<string | null>; // Returns error message or null
    isSubmitting: boolean;
}

const AddRefereeModal: React.FC<AddRefereeModalProps> = ({
    isOpen,
    onClose,
    onSubmit,
    isSubmitting
}) => {
    const [email, setEmail] = useState("");
    const [emailError, setEmailError] = useState("");

    const validateEmail = (email: string): boolean => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        // Reset error
        setEmailError("");

        // Validate email
        if (!email.trim()) {
            setEmailError("Vui lòng nhập email");
            return;
        }

        if (!validateEmail(email.trim())) {
            setEmailError("Email không hợp lệ");
            return;
        }

        const error = await onSubmit(email.trim());
        if (error) {
            setEmailError(error); // Show error from API in modal
        } else {
            setEmail(""); // Success, clear form
        }
    };

    const handleClose = () => {
        setEmail("");
        setEmailError("");
        onClose();
    };

    if (!isOpen) return null;

    return createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="bg-gray-900 border border-white/10 rounded-2xl shadow-2xl max-w-md w-full flex flex-col animate-fadeIn">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-white/10">
                    <h3 className="text-lg font-bold text-white">Thêm Trọng tài</h3>
                    <button
                        onClick={handleClose}
                        className="p-1.5 hover:bg-white/10 rounded-lg transition-colors text-gray-400 hover:text-white"
                        disabled={isSubmitting}
                    >
                        <FiX className="w-5 h-5" />
                    </button>
                </div>

                {/* Body */}
                <form onSubmit={handleSubmit}>
                    <div className="p-6 space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1.5">
                                Email trọng tài <span className="text-red-500">*</span>
                            </label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <FiMail className="h-5 w-5 text-gray-400" />
                                </div>
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => {
                                        setEmail(e.target.value);
                                        setEmailError("");
                                    }}
                                    placeholder="referee@example.com"
                                    className={`w-full bg-black/20 border ${
                                        emailError
                                            ? "border-red-500 focus:border-red-500"
                                            : "border-white/10 focus:border-purple-500"
                                    } rounded-lg pl-10 px-4 py-2.5 text-white focus:outline-none transition-colors`}
                                    disabled={isSubmitting}
                                />
                            </div>
                            {emailError && (
                                <p className="mt-1 text-sm text-red-400">
                                    {emailError}
                                </p>
                            )}
                        </div>

                        <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
                            <p className="text-sm text-blue-400 font-medium mb-2">
                                Lưu ý:
                            </p>
                            <ul className="text-sm text-gray-300 space-y-1 list-disc list-inside">
                                <li>Hệ thống sẽ tự động tạo tài khoản với mật khẩu ngẫu nhiên</li>
                                <li>Email xác thực sẽ được gửi đến địa chỉ email này</li>
                                <li>Trọng tài cần xác nhận email để kích hoạt tài khoản</li>
                            </ul>
                        </div>
                    </div>

                    {/* Footer */}
                    <div className="flex items-center justify-end gap-3 p-4 border-t border-white/10">
                        <button
                            type="button"
                            onClick={handleClose}
                            className="px-4 py-2 text-sm font-medium text-gray-300 bg-white/5 border border-white/10 rounded-lg hover:bg-white/10 transition-colors"
                            disabled={isSubmitting}
                        >
                            Hủy
                        </button>
                        <button
                            type="submit"
                            className="px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-purple-600 to-pink-600 rounded-lg hover:from-purple-700 hover:to-pink-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                            disabled={isSubmitting}
                        >
                            {isSubmitting ? (
                                <>
                                    <FiLoader className="w-4 h-4 animate-spin" />
                                    Đang xử lý...
                                </>
                            ) : (
                                <>
                                    <FiUserPlus className="w-4 h-4" />
                                    Thêm trọng tài
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>,
        document.body
    );
};

export default AddRefereeModal;
