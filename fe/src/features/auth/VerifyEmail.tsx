import { useEffect, useState } from "react";
import { FaCheckCircle, FaEnvelope } from "react-icons/fa";
import { useNavigate } from "react-router";
import { toast } from "react-toastify";
import SetPasswordModal from "./components/SetPasswordModal";
import authService from "./services/authService";

const VerifyEmail = () => {
    const navigate = useNavigate();

    // Lấy token từ URL parameters bằng cách thủ công
    const getTokenFromURL = () => {
        const urlParams = new URLSearchParams(window.location.search);
        return urlParams.get('token');
    };

    const token = getTokenFromURL();

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState(false);
    const [email, setEmail] = useState("");
    const [showSetPasswordModal, setShowSetPasswordModal] = useState(false);
    const [setPasswordLoading, setSetPasswordLoading] = useState(false);
    const [_roleId, setRoleId] = useState<number | null>(null);


    useEffect(() => {
        if (!token) {
            navigate("/404");
        }
        getEMailByToken(token!).then(email => {
            setEmail(email);
            if (!email) {
                setError("Liên kết xác thực đã hết hạn hoặc không hợp lệ");
            }
        });

    }, [token]);

    const getEMailByToken = async (token: string) => {
        try {
            const response = await authService.getEmailByToken(token);
            return response.data.data;
        } catch (err) {
            console.log("Get email by token failed:", err);

        }
    };

    const handleVerifyEmail = async () => {
        if (!token) {
            return;
        }
        try {
            setLoading(true);
            setError("");

            const response = await authService.verifyEmail(token);
            console.log("Email verified successfully:", response.data);

            // Lấy roleId từ response
            const verifiedRoleId = response.data.data?.roleId;
            setRoleId(verifiedRoleId);

            // Nếu là referee (roleId = 4), hiện modal tạo password
            if (verifiedRoleId === 4) {
                setShowSetPasswordModal(true);
            } else {
                // User thường, chuyển về trang login
                setSuccess(true);
            }

        } catch (err: any) {
            console.log("Email verification failed:", err);

            if (err?.data?.message) {
                setError(err.data.message);
            } else {
                setError("Xác thực email thất bại.");
            }
        } finally {
            setLoading(false);
        }
    };

    const handleSetPassword = async (password: string, confirmPassword: string) => {
        if (!token) {
            toast.error("Token không hợp lệ");
            return;
        }

        try {
            setSetPasswordLoading(true);
            await authService.setRefereePassword(token, password, confirmPassword);

            toast.success("Tạo mật khẩu thành công! Bạn có thể đăng nhập ngay.");
            setShowSetPasswordModal(false);
            setSuccess(true);
        } catch (err: any) {
            console.error("Set password failed:", err);

            const errorMessage = err?.response?.data?.message || err?.data?.message || "Tạo mật khẩu thất bại";
            toast.error(errorMessage);
        } finally {
            setSetPasswordLoading(false);
        }
    };


    const handleBackToLogin = () => {
        navigate("/login");
    };

    // Success screen
    if (success) {
        return (
            <div className="min-h-screen bg-brand-bg-main flex items-center justify-center p-4">
                {/* Background Pattern */}
                <div
                    className="absolute inset-0 opacity-10"
                    style={{
                        backgroundImage:
                            'url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%239C92AC\' fill-opacity=\'0.05\'%3E%3Cpath d=\'m36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")',
                    }}
                ></div>

                <div className="w-full max-w-md bg-brand-surface/90 backdrop-blur-xl rounded-theme shadow-theme-xl border-theme border-brand-border-subtle p-8 text-center">
                    {/* Logo */}
                    <div
                        onClick={() => navigate('/homepage')}
                        className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4 shadow-lg cursor-pointer hover:scale-110 transition-transform duration-200"
                    >
                        <img
                            src="/Arenium.png"
                            alt="Arenium Logo"
                            className="w-full h-full object-contain"
                        />
                    </div>

                    {/* Success Icon */}
                    <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-green-500/20 flex items-center justify-center">
                        <FaCheckCircle className="w-8 h-8 text-green-500" />
                    </div>

                    <h1 className="text-2xl font-bold text-brand-text-main mb-4">
                        Xác thực thành công!
                    </h1>

                    <div className="mb-6 p-4 bg-green-500/10 border border-green-500/50 rounded-theme">
                        <p className="text-green-400 text-sm">
                            Tài khoản của bạn đã được kích hoạt thành công. Bạn có thể đăng nhập ngay bây giờ.
                        </p>
                    </div>

                    <button
                        onClick={handleBackToLogin}
                        className="btn-primary-theme w-full py-4 font-semibold transition-all duration-200 shadow-theme-md hover:shadow-theme-lg transform hover:-translate-y-0.5"
                    >
                        Đăng nhập ngay
                    </button>
                </div>
            </div>
        );
    }

    // Main verify screen
    return (
        <div className="min-h-screen bg-brand-bg-main flex items-center justify-center p-4">
            {/* Background Pattern */}
            <div
                className="absolute inset-0 opacity-10"
                style={{
                    backgroundImage:
                        'url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%239C92AC\' fill-opacity=\'0.05\'%3E%3Cpath d=\'m36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")',
                }}
            ></div>

            {/* Set Password Modal - cho referee */}
            <SetPasswordModal
                isOpen={showSetPasswordModal}
                onClose={() => setShowSetPasswordModal(false)}
                onSubmit={handleSetPassword}
                loading={setPasswordLoading}
            />

            <div className="w-full max-w-md bg-brand-surface/90 backdrop-blur-xl rounded-theme shadow-theme-xl border-theme border-brand-border-subtle p-8">
                {/* Header */}
                <div className="text-center mb-6">
                    <div
                        onClick={() => navigate('/homepage')}
                        className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4 shadow-lg cursor-pointer hover:scale-110 transition-transform duration-200"
                    >
                        <img
                            src="/Arenium.png"
                            alt="Arenium Logo"
                            className="w-full h-full object-contain"
                        />
                    </div>
                    <h1 className="text-3xl font-bold text-brand-text-main mb-2">
                        Xác thực Email
                    </h1>
                    <p className="text-brand-text-muted text-sm">
                        Xác nhận email của bạn để kích hoạt tài khoản
                    </p>
                </div>

                {/* Error Alert */}
                {error && (
                    <div className="mb-4 p-4 bg-red-500/10 border border-red-500/50 rounded-theme text-red-400 text-sm">
                        {error}
                    </div>
                )}

                {/* Email Info */}
                {email && (
                    <div className="mb-6 p-4 bg-brand-surface border-theme border-brand-border-subtle rounded-theme">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-brand-accent/20 flex items-center justify-center flex-shrink-0">
                                <FaEnvelope className="w-5 h-5 text-brand-accent" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-xs text-brand-text-muted mb-1">Email xác thực:</p>
                                <p className="text-sm text-brand-text-main font-medium truncate">{email}</p>
                            </div>
                        </div>
                    </div>
                )}

                {/* Action Buttons */}
                <div className="space-y-4">
                    {email && (
                        <button
                            onClick={handleVerifyEmail}
                            disabled={loading}
                            className="btn-primary-theme w-full py-4 font-semibold transition-all duration-200 shadow-theme-md hover:shadow-theme-lg transform hover:-translate-y-0.5 disabled:opacity-50 disabled:transform-none flex items-center justify-center"
                        >
                            {loading ? (
                                <>
                                    <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                                    Đang xác thực...
                                </>
                            ) : (
                                "Xác thực Email"
                            )}
                        </button>
                    )}

                    <button
                        onClick={handleBackToLogin}
                        className="w-full py-3 text-center text-brand-text-muted hover:text-brand-text-main transition-colors text-sm underline"
                    >
                        Về trang đăng nhập
                    </button>
                </div>
            </div>
        </div>
    );
};

export default VerifyEmail;
