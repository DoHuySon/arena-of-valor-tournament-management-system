import { useState } from "react";
import { FaCheckCircle } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import authService from "./services/authService";

const SetPassword = () => {
    const navigate = useNavigate();
    const { logout } = useAuth();
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState(false);

    const validatePassword = () => {
        if (password.length < 6) {
            setError("Mật khẩu phải có ít nhất 6 ký tự");
            return false;
        }
        if (password !== confirmPassword) {
            setError("Mật khẩu xác nhận không khớp");
            return false;
        }
        return true;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");

        if (!validatePassword()) return;

        try {
            setIsLoading(true);
            await authService.setPassword(password, confirmPassword);
            setSuccess(true);

            // Chờ 2 giây rồi chuyển về trang chủ
            setTimeout(() => {
                navigate("/");
            }, 2000);
        } catch (err: any) {
            console.error("Set password error:", err);
            setError(err.response?.data?.message || "Có lỗi xảy ra. Vui lòng thử lại.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleCancel = async () => {
        // Đăng xuất và quay về trang login
        await logout();
        navigate("/login");
    };

    if (success) {
        return (
            <div className="min-h-screen bg-brand-bg-main flex items-center justify-center p-4">
                <div className="w-full max-w-md bg-brand-surface/90 backdrop-blur-xl rounded-theme shadow-theme-xl border-theme border-brand-border-subtle p-8 text-center">
                    <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-green-500/20 flex items-center justify-center">
                        <FaCheckCircle className="w-8 h-8 text-green-500" />
                    </div>
                    <h2 className="text-2xl font-bold text-brand-text-main mb-2">
                        Đặt mật khẩu thành công!
                    </h2>
                    <p className="text-brand-text-muted mb-4">
                        Bạn sẽ được chuyển về trang chủ trong giây lát...
                    </p>
                    <div className="animate-spin w-6 h-6 border-2 border-brand-accent border-t-transparent rounded-full mx-auto"></div>
                </div>
            </div>
        );
    }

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
                        Đặt mật khẩu
                    </h1>
                    <p className="text-brand-text-muted text-sm">
                        Vui lòng đặt mật khẩu để hoàn tất việc đăng ký tài khoản
                    </p>
                </div>

                {/* Error Alert */}
                {error && (
                    <div className="mb-4 p-4 bg-red-500/10 border border-red-500/50 rounded-theme text-red-400 text-sm">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    {/* Password Input */}
                    <div className="mb-4">
                        <label className="block text-brand-text-muted text-sm mb-2">
                            Mật khẩu mới
                        </label>
                        <div className="relative">
                            <input
                                className="input-theme w-full p-4 pr-12"
                                type={showPassword ? "text" : "password"}
                                placeholder="Nhập mật khẩu"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-4 top-1/2 transform -translate-y-1/2 text-brand-text-muted hover:text-brand-text-main transition-colors"
                            >
                                {showPassword ? (
                                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M3.707 2.293a1 1 0 00-1.414 1.414l14 14a1 1 0 001.414-1.414l-1.473-1.473A10.014 10.014 0 0019.542 10C18.268 5.943 14.478 3 10 3a9.958 9.958 0 00-4.512 1.074l-1.78-1.781zm4.261 4.26l1.514 1.515a2.003 2.003 0 012.45 2.45l1.514 1.514a4 4 0 00-5.478-5.478z" clipRule="evenodd" />
                                        <path d="M12.454 16.697L9.75 13.992a4 4 0 01-3.742-3.741L2.335 6.578A9.98 9.98 0 00.458 10c1.274 4.057 5.065 7 9.542 7 .847 0 1.669-.105 2.454-.303z" />
                                    </svg>
                                ) : (
                                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                                        <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                                        <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
                                    </svg>
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Confirm Password Input */}
                    <div className="mb-4">
                        <label className="block text-brand-text-muted text-sm mb-2">
                            Xác nhận mật khẩu
                        </label>
                        <div className="relative">
                            <input
                                className="input-theme w-full p-4 pr-12"
                                type={showConfirmPassword ? "text" : "password"}
                                placeholder="Nhập lại mật khẩu"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                required
                            />
                            <button
                                type="button"
                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                className="absolute right-4 top-1/2 transform -translate-y-1/2 text-brand-text-muted hover:text-brand-text-main transition-colors"
                            >
                                {showConfirmPassword ? (
                                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M3.707 2.293a1 1 0 00-1.414 1.414l14 14a1 1 0 001.414-1.414l-1.473-1.473A10.014 10.014 0 0019.542 10C18.268 5.943 14.478 3 10 3a9.958 9.958 0 00-4.512 1.074l-1.78-1.781zm4.261 4.26l1.514 1.515a2.003 2.003 0 012.45 2.45l1.514 1.514a4 4 0 00-5.478-5.478z" clipRule="evenodd" />
                                        <path d="M12.454 16.697L9.75 13.992a4 4 0 01-3.742-3.741L2.335 6.578A9.98 9.98 0 00.458 10c1.274 4.057 5.065 7 9.542 7 .847 0 1.669-.105 2.454-.303z" />
                                    </svg>
                                ) : (
                                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                                        <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                                        <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
                                    </svg>
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Password Requirements */}
                    <div className="text-sm text-brand-text-muted mb-6">
                        <p className="mb-1">Yêu cầu mật khẩu:</p>
                        <ul className="list-disc list-inside space-y-1">
                            <li className={password.length >= 6 ? "text-green-400" : ""}>
                                Ít nhất 6 ký tự
                            </li>
                            <li className={password === confirmPassword && password.length > 0 ? "text-green-400" : ""}>
                                Mật khẩu xác nhận phải khớp
                            </li>
                        </ul>
                    </div>

                    {/* Submit Button */}
                    <button
                        type="submit"
                        disabled={isLoading}
                        className="btn-primary-theme w-full py-4 font-semibold transition-all duration-200 shadow-theme-md hover:shadow-theme-lg transform hover:-translate-y-0.5 disabled:opacity-50 disabled:transform-none flex items-center justify-center"
                    >
                        {isLoading ? (
                            <>
                                <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                                Đang xử lý...
                            </>
                        ) : (
                            "Đặt mật khẩu"
                        )}
                    </button>

                    {/* Cancel Button */}
                    <button
                        type="button"
                        onClick={handleCancel}
                        className="w-full py-3 mt-4 text-center text-brand-text-muted hover:text-brand-text-main transition-colors text-sm"
                    >
                        Hủy và quay lại đăng nhập
                    </button>
                </form>
            </div>
        </div>
    );
};

export default SetPassword;
