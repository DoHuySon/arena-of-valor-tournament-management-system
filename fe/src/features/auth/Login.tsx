import { useState } from "react";
import { Link, useNavigate } from "react-router";
import Alert from "../../components/ui/alert/Alert";
import { useAuth } from "../../context/AuthContext";
import Button from "../auth/components/Button";
import GoogleLoginButton from "./components/GoogleLoginButton";
import authService from "./services/authService";

const Login = () => {
    const [authRequest, setAuthRequest] = useState({
        email: "",
        password: "",
    });
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState(""); // API errors

    // Thêm state errors cho field validation
    const [errors, setErrors] = useState({
        email: "",
        password: "",
    });

    const { login } = useAuth();
    const navigate = useNavigate();

    // Hàm validation
    const validateEmail = (email: string) => {
        if (!email || !email.trim()) return "Email không được để trống";
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) return "Email không hợp lệ";
        return "";
    };

    const validatePassword = (password: string) => {
        if (!password) return "Mật khẩu không được để trống";
        // Kiểm tra nếu password chỉ toàn space
        if (password.trim() === "") return "Mật khẩu không được để trống";
        return "";
    };

    const handleLogin = async () => {
        try {
            // Validate tất cả các trường trước khi submit
            const emailError = validateEmail(authRequest.email);
            const passwordError = validatePassword(authRequest.password);

            // Cập nhật state errors
            setErrors({
                email: emailError,
                password: passwordError,
            });

            // Kiểm tra nếu có lỗi thì không submit
            if (emailError || passwordError) {
                return;
            }

            setLoading(true);
            setError("");
            const response = await authService.login(
                authRequest.email.trim(),
                authRequest.password
            );
            const { accessToken, refreshToken } = response.data.data;
            await login(accessToken, refreshToken);
            navigate("/");
        } catch (err: any) {
            console.log(err);
            if (err.response) {
                const errorData = err.response.data;
                setError(errorData?.message || "Đã có lỗi xảy ra. Vui lòng thử lại.");
            } else {
                setError("Có lỗi không xác định xảy ra. Vui lòng thử lại.");
            }
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e: any) => {
        const { name, value } = e.target;

        // Xử lý đặc biệt cho password - nếu toàn space thì clear
        let finalValue = value;
        if (name === "password" && value.trim() === "" && value.length > 0) {
            finalValue = "";
        }

        // Cập nhật authRequest
        const updatedRequest = { ...authRequest, [name]: finalValue };
        setAuthRequest(updatedRequest);

        // Clear API error when user starts typing
        if (error) {
            setError("");
        }

        // Validate field và cập nhật field error
        let fieldError = "";
        switch (name) {
            case "email":
                fieldError = validateEmail(finalValue);
                break;
            case "password":
                fieldError = validatePassword(finalValue);
                break;
            default:
                break;
        }

        // Cập nhật state errors
        setErrors(prev => ({ ...prev, [name]: fieldError }));
    };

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

            <div className="w-full max-w-4xl flex bg-brand-surface/90 backdrop-blur-xl rounded-theme shadow-theme-xl border-theme border-brand-border-subtle overflow-hidden">
                {/* Left Side - Image */}
                <div className="hidden lg:flex lg:w-1/2 relative">
                    <div className="absolute inset-0 bg-brand-accent-soft/20 z-10"></div>
                    <img
                        src="https://res.cloudinary.com/drdm7ckas/image/upload/v1763741489/481114748_1045347137627093_4680252009671337082_n_txikvq.jpg"
                        alt="Giải đấu Liên Quân Mobile"
                        className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 z-20 flex flex-col justify-center items-center text-brand-text-main p-8">
                        <div className="text-center">
                            <h2 className="text-3xl font-bold mb-4 drop-shadow-lg">
                                Liên Quân Mobile
                            </h2>
                            <p className="text-md opacity-90 drop-shadow-md text-brand-text-muted">
                                Tham gia giải đấu đỉnh cao nhất
                            </p>
                        </div>
                    </div>
                </div>

                {/* Right Side - Login Form */}
                <div className="w-full lg:w-1/2 p-8 lg:p- flex flex-col justify-center">
                    <div className="max-w-md mx-auto w-full">
                        {/* Header */}
                        <div className="text-center mb-4">
                            <div
                                onClick={() => window.location.href = '/homepage'}
                                className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4 shadow-lg cursor-pointer hover:scale-110 transition-transform duration-200"
                            >
                                <img
                                    src="/Arenium.png"
                                    alt="Arenium Logo"
                                    className="w-full h-full object-contain"
                                />
                            </div>
                            <h1 className="text-4xl font-bold text-brand-text-main">
                                Đăng nhập
                            </h1>
                        </div>

                        {/* Error Alert */}
                        {error && (
                            <div className="mb-2">
                                <Alert
                                    message={error}
                                    variant="error"
                                    title="Lỗi Đăng Nhập"
                                />
                            </div>
                        )}

                        {/* Email Input */}
                        <div className="mb-4">
                            <label className="block text-brand-text-muted text-sm mb-2">
                                Địa chỉ Email
                            </label>
                            <input
                                className="input-theme w-full p-4"
                                type="email"
                                placeholder="Nhập email của bạn"
                                name="email"
                                value={authRequest.email}
                                onChange={handleChange}
                                tabIndex={2}
                            />
                            {errors.email && (
                                <p className="text-red-400 text-xs mt-1">{errors.email}</p>
                            )}
                        </div>

                        {/* Password Input */}
                        <div className="mb-4">
                            <div className="flex items-center justify-between mb-2">
                                <label className="block text-brand-text-muted text-sm ">
                                    Mật khẩu
                                </label>
                                <Link
                                    to="/forgot-password"
                                    tabIndex={5}
                                    className="text-sm text-brand-accent hover:text-brand-text-main transition-colors"
                                >
                                    Quên mật khẩu?
                                </Link>
                            </div>
                            <div className="relative">
                                <input
                                    className="input-theme w-full p-4 pr-12 [&::-ms-reveal]:hidden [&::-ms-clear]:hidden [&::-webkit-credentials-auto-fill-button]:hidden [&::-webkit-strong-password-auto-fill-button]:hidden"
                                    type={showPassword ? "text" : "password"}
                                    placeholder="Nhập mật khẩu của bạn"
                                    name="password"
                                    value={authRequest.password}
                                    onChange={handleChange}
                                    autoComplete="current-password"
                                    tabIndex={3}
                                />
                                <button
                                    tabIndex={-1}
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-4 top-1/2 transform -translate-y-1/2 text-brand-text-muted hover:text-brand-text-main transition-colors"
                                >
                                    {showPassword ? (
                                        <svg
                                            className="w-5 h-5"
                                            fill="currentColor"
                                            viewBox="0 0 20 20"
                                        >
                                            <path
                                                fillRule="evenodd"
                                                d="M3.707 2.293a1 1 0 00-1.414 1.414l14 14a1 1 0 001.414-1.414l-1.473-1.473A10.014 10.014 0 0019.542 10C18.268 5.943 14.478 3 10 3a9.958 9.958 0 00-4.512 1.074l-1.78-1.781zm4.261 4.26l1.514 1.515a2.003 2.003 0 012.45 2.45l1.514 1.514a4 4 0 00-5.478-5.478z"
                                                clipRule="evenodd"
                                            />
                                            <path d="M12.454 16.697L9.75 13.992a4 4 0 01-3.742-3.741L2.335 6.578A9.98 9.98 0 00.458 10c1.274 4.057 5.065 7 9.542 7 .847 0 1.669-.105 2.454-.303z" />
                                        </svg>
                                    ) : (
                                        <svg
                                            className="w-5 h-5"
                                            fill="currentColor"
                                            viewBox="0 0 20 20"
                                        >
                                            <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                                            <path
                                                fillRule="evenodd"
                                                d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z"
                                                clipRule="evenodd"
                                            />
                                        </svg>
                                    )}
                                </button>
                            </div>
                            {errors.password && (
                                <p className="text-red-400 text-xs mt-1">{errors.password}</p>
                            )}
                        </div>

                        {/* Login Button */}
                        <Button
                            title="Đăng Nhập"
                            className="btn-primary-theme w-full py-4 font-semibold transition-all duration-200 shadow-theme-md hover:shadow-theme-lg transform hover:-translate-y-0.5 disabled:opacity-50 disabled:transform-none"
                            handleClick={handleLogin}
                            loading={loading}
                            tabIndex={4}
                            disabled={!!(errors.email || errors.password)}
                        />

                        {/* Divider */}
                        <div className="flex items-center my-6">
                            <div className="flex-1 border-t border-brand-border-subtle/60"></div>
                            <span className="px-4 text-brand-text-muted text-sm">hoặc</span>
                            <div className="flex-1 border-t border-brand-border-subtle/60"></div>
                        </div>

                        {/* Google Login Button */}
                        <GoogleLoginButton
                            onError={setError}
                            content="Tiếp tục với Google"
                        />

                        {/* Sign Up Link */}
                        <p className="text-center text-brand-text-muted text-sm mt-6">
                            Chưa có tài khoản?{" "}
                            <a
                                href="/register"
                                className="text-brand-accent hover:text-brand-text-main transition-colors"
                            >
                                Đăng ký tài khoản
                            </a>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
