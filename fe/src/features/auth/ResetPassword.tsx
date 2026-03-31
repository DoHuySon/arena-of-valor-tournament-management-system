import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import Alert from "../../components/ui/alert/Alert";
import Button from "./components/Button";
import authService from "./services/authService";

const ResetPassword = () => {
    const navigate = useNavigate();
    
    const getTokenFromURL = () => {
        const urlParams = new URLSearchParams(window.location.search);
        return urlParams.get('token');
    };

    const token = getTokenFromURL();

    const [passwords, setPasswords] = useState({
        newPassword: "",
        confirmPassword: "",
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState(false);
    const [email, setEmail] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    
    const [errors, setErrors] = useState({
        newPassword: "",
        confirmPassword: "",
    });

    useEffect(() => {
    if (!token) {
        navigate("/404");
        return;
    }

    getEmailByToken(token).then(email => {
        setEmail(email);
        if (!email) {
            setError("Link đặt lại mật khẩu đã hết hạn hoặc không hợp lệ");
        }
    });
}, [token]);

const getEmailByToken = async (token: string) => {
    try {
        const response = await authService.getEmailByResetToken(token);
        return response.data.data;  
    } catch (err) {
        console.log("Get email by reset token failed:", err);
        return "";
    }
};


    const validatePassword = (password: string) => {
        if (!password) return "Mật khẩu không được để trống";
        const passwordRegex = /^[A-Za-z0-9.]{6,}$/;
        if (!passwordRegex.test(password)) return "Mật khẩu phải có ít nhất 6 ký tự, chỉ gồm chữ, số ";
        return "";
    };

    const validateConfirmPassword = (confirmPassword: string, password: string) => {
        if (!confirmPassword) return "Xác nhận mật khẩu không được để trống";
        if (confirmPassword !== password) return "Mật khẩu không khớp";
        return "";
    };

    const handleResetPassword = async () => {
        if (!token || !email) return;

        const newPasswordError = validatePassword(passwords.newPassword);
        const confirmError = validateConfirmPassword(passwords.confirmPassword, passwords.newPassword);

        setErrors({
            newPassword: newPasswordError,
            confirmPassword: confirmError,
        });

        if (newPasswordError || confirmError) return;

        try {
            setLoading(true);
            setError("");
            await authService.resetPassword(token, passwords.newPassword);
            setSuccess(true);
        } catch (err: any) {
            setError(err?.data?.message || "Đặt lại mật khẩu thất bại.");
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        const updatedPasswords = { ...passwords, [name]: value };
        setPasswords(updatedPasswords);

        if (error) setError("");

        let fieldError = "";
        if (name === "newPassword") {
            fieldError = validatePassword(value);
            if (updatedPasswords.confirmPassword) {
                const confirmError = validateConfirmPassword(updatedPasswords.confirmPassword, value);
                setErrors(prev => ({ ...prev, confirmPassword: confirmError }));
            }
        } else if (name === "confirmPassword") {
            fieldError = validateConfirmPassword(value, updatedPasswords.newPassword);
        }

        setErrors(prev => ({ ...prev, [name]: fieldError }));
    };
        if (error) {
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

            <div className="w-full max-w-md bg-brand-surface/90 backdrop-blur-xl rounded-theme shadow-theme-xl border-theme border-red-500/30 p-8">
                <div className="text-center">
                    {/* Icon */}
                    <div className="inline-flex items-center justify-center w-20 h-20 bg-red-500/20 rounded-full mb-6 shadow-theme-lg">
                        <svg
                            className="w-10 h-10 text-red-400"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                        >
                            <path
                                fillRule="evenodd"
                                d="M18.364 5.636a9 9 0 11-12.728 0 9 9 0 0112.728 0zM10 13a1 1 0 100-2 1 1 0 000 2zm0-4a1 1 0 01-1-1V6a1 1 0 112 0v2a1 1 0 01-1 1z"
                                clipRule="evenodd"
                            />
                        </svg>
                    </div>

                    {/* Title */}
                    <h1 className="text-3xl font-bold text-brand-text-main mb-4">
                        Liên kết không hợp lệ
                    </h1>

                    {/* Alert Box */}
                    <div className="bg-red-500/10 border border-red-500/30 rounded-theme p-4 mb-6">
                        <p className="text-red-300 text-sm">
                            Link đặt lại mật khẩu đã hết hạn hoặc không hợp lệ. 
                            Vui lòng yêu cầu lại liên kết mới.
                        </p>
                    </div>
                    <button
                        onClick={() => navigate("/login")}
                        className="btn-primary-theme w-full py-3 font-semibold transition-all duration-200 shadow-theme-md"
                    >
                        Về trang đăng nhập
                    </button>
                    </div>
                </div>
            </div>
        );
    }
    if (success) {
        return (
            <div className="min-h-screen bg-brand-bg-main flex items-center justify-center p-4">
                <div className="absolute inset-0 opacity-10" style={{
                    backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%239C92AC\' fill-opacity=\'0.05\'%3E%3Cpath d=\'m36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")'
                }}></div>

                <div className="w-full max-w-md bg-brand-surface/90 backdrop-blur-xl rounded-theme shadow-theme-xl border-theme border-brand-border-subtle p-8">
                    <div className="text-center">
                        <div className="inline-flex items-center justify-center w-20 h-20 bg-green-500/20 rounded-full mb-6 shadow-theme-lg">
                            <svg className="w-10 h-10 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                            </svg>
                        </div>

                        <h1 className="text-3xl font-bold text-brand-text-main mb-4">Đặt lại mật khẩu thành công!</h1>

                        <div className="bg-green-500/10 border border-green-500/30 rounded-theme p-4 mb-6">
                            <p className="text-green-400 text-sm">
                                Mật khẩu của bạn đã được cập nhật. Bạn có thể đăng nhập với mật khẩu mới.
                            </p>
                        </div>

                        <Button
                            title="Đăng nhập ngay"
                            className="btn-primary-theme w-full py-3 font-semibold transition-all duration-200 shadow-theme-md"
                            handleClick={() => navigate("/login")}
                        />
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-brand-bg-main flex items-center justify-center p-4">
            <div className="absolute inset-0 opacity-10" style={{
                backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%239C92AC\' fill-opacity=\'0.05\'%3E%3Cpath d=\'m36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")'
            }}></div>

            <div className="w-full max-w-md bg-brand-surface/90 backdrop-blur-xl rounded-theme shadow-theme-xl border-theme border-brand-border-subtle p-8">
                <div className="text-center mb-6">
                    <div className="inline-flex items-center justify-center w-16 h-16 bg-brand-accent rounded-theme mb-4 shadow-theme-lg">
                        <svg className="w-8 h-8 text-brand-text-main" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                        </svg>
                    </div>
                    <h1 className="text-3xl font-bold text-brand-text-main mb-2">Đặt lại mật khẩu</h1>
                    <p className="text-brand-text-muted text-sm">Nhập mật khẩu mới cho tài khoản của bạn</p>
                </div>

                {error && (
                    <div className="mb-6">
                        <Alert message={error} variant="error" title="Lỗi" />
                    </div>
                )}

                {email && (
                    <div className="bg-brand-surface-soft rounded-theme p-3 mb-6 border border-brand-border-subtle">
                        <p className="text-brand-text-muted text-xs mb-1">Email:</p>
                        <p className="text-brand-text-main font-mono text-xs break-all">{email}</p>
                    </div>
                )}

                <div className="space-y-4 mb-6">
                    <div>
                        <label className="block text-brand-text-muted text-sm font-medium mb-2">
                            Mật khẩu mới
                        </label>
                        <div className="relative">
                            <input
                                className="input-theme w-full p-4 pr-12"
                                type={showPassword ? "text" : "password"}
                                placeholder="Nhập mật khẩu mới"
                                name="newPassword"
                                value={passwords.newPassword}
                                onChange={handleChange}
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
                        {errors.newPassword && (
                            <p className="text-red-400 text-xs mt-1">{errors.newPassword}</p>
                        )}
                    </div>

                    <div>
                        <label className="block text-brand-text-muted text-sm font-medium mb-2">
                            Xác nhận mật khẩu mới
                        </label>
                        <div className="relative">
                            <input
                                className="input-theme w-full p-4 pr-12"
                                type={showConfirmPassword ? "text" : "password"}
                                placeholder="Nhập lại mật khẩu mới"
                                name="confirmPassword"
                                value={passwords.confirmPassword}
                                onChange={handleChange}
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
                        {errors.confirmPassword && (
                            <p className="text-red-400 text-xs mt-1">{errors.confirmPassword}</p>
                        )}
                    </div>
                </div>

                <Button
                    title="Đặt lại mật khẩu"
                    className="btn-primary-theme w-full py-4 font-semibold transition-all duration-200 shadow-theme-md hover:shadow-theme-lg transform hover:-translate-y-0.5 disabled:opacity-50 disabled:transform-none mb-4"
                    handleClick={handleResetPassword}
                    loading={loading}
                    disabled={loading || !email || !!(errors.newPassword || errors.confirmPassword)}
                />

                <button
                    onClick={() => navigate("/login")}
                    className="w-full text-brand-accent hover:text-brand-text-main py-2 font-medium text-sm transition-colors"
                >
                    Về trang đăng nhập
                </button>
            </div>
        </div>
    );
};

export default ResetPassword;
