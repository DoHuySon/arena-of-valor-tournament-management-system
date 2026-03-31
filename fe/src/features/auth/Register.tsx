import { useState } from "react";
import Alert from "../../components/ui/alert/Alert";
import Button from "../auth/components/Button";
import GoogleLoginButton from "./components/GoogleLoginButton";
import authService from "./services/authService";

const Register = () => {
    const [authRequest, setAuthRequest] = useState({
        name: "",
        email: "",
        password: "",
        confirmPassword: "",
    });
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [registrationSuccess, setRegistrationSuccess] = useState(false);
    const [error, setError] = useState(""); // Giữ lại cho API errors

    // Thêm state errors mới cho field validation
    const [errors, setErrors] = useState({
        name: "",
        email: "",
        password: "",
        confirmPassword: "",
    });

    // Hàm validation
    const validateName = (name: string) => {
        if (!name || !name.trim()) return "Họ và tên không được để trống";
        // Chỉ cho phép chữ cái và khoảng trắng (Unicode-friendly)
        const nameRegex = /^[\p{L} ]+$/u;
        if (!nameRegex.test(name)) return "Họ và tên chỉ được chứa chữ cái";
        return "";
    };

    const validateEmail = (email: string) => {
        if (!email || !email.trim()) return "Email không được để trống";
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) return "Email không hợp lệ";
        return "";
    };

    const validatePassword = (password: string) => {
        if (!password) return "Mật khẩu không được để trống";
        // Mật khẩu phải có ít nhất 6 ký tự, chỉ gồm chữ và số
        const passwordRegex = /^[A-Za-z0-9.]{6,}$/;
        if (!passwordRegex.test(password)) return "Mật khẩu phải có ít nhất 6 ký tự, chỉ gồm chữ, số và dấu chấm";
        return "";
    };

    const validateConfirmPassword = (confirmPassword: string, password: string) => {
        if (!confirmPassword) return "Xác nhận mật khẩu không được để trống";
        if (confirmPassword !== password) return "Mật khẩu không khớp";
        return "";
    };

    const handleRegister = async () => {
        try {
            // Validate tất cả các trường trước khi submit
            const nameError = validateName(authRequest.name);
            const emailError = validateEmail(authRequest.email);
            const passwordError = validatePassword(authRequest.password);
            const confirmError = validateConfirmPassword(authRequest.confirmPassword, authRequest.password);

            // Cập nhật state errors
            setErrors({
                name: nameError,
                email: emailError,
                password: passwordError,
                confirmPassword: confirmError,
            });

            // Kiểm tra nếu có lỗi thì không submit
            if (nameError || emailError || passwordError || confirmError) {
                return;
            }

            setLoading(true);
            setError(""); // Clear API error trước khi gọi API

            const response = await authService.register(authRequest.email.trim(), authRequest.password, authRequest.name.trim());
            console.log("Registration response:", response.data.message);
            setRegistrationSuccess(true);
        } catch (err: any) {
            console.log(err);

            // Xử lý các trường hợp lỗi từ API
            if (err) {
                const status = err.status;
                if (status === 409) {
                    setError("Email đã được sử dụng. Vui lòng sử dụng email khác.");
                } else {
                    const errorData = err.data;
                    setError(errorData?.message || "Đã có lỗi xảy ra trong quá trình đăng ký. Vui lòng thử lại.");
                }
            } else {
                setError("Có lỗi không xác định xảy ra. Vui lòng thử lại.");
            }
        } finally {
            setLoading(false);
        }
    };

    const handleBackToRegister = () => {
        setRegistrationSuccess(false);
        setError(""); // Clear error khi quay lại
        setErrors({ name: "", email: "", password: "", confirmPassword: "" }); // Clear field errors
        setAuthRequest({ name: "", email: "", password: "", confirmPassword: "" });
    };

    const handleChange = (e: any) => {
        const { name, value } = e.target;

        // Cập nhật authRequest
        const updatedRequest = { ...authRequest, [name]: value };
        setAuthRequest(updatedRequest);

        // Clear API error when user starts typing
        if (error) {
            setError("");
        }

        // Validate field và cập nhật field error
        let fieldError = "";
        switch (name) {
            case "name":
                fieldError = validateName(value);
                break;
            case "email":
                fieldError = validateEmail(value);
                break;
            case "password":
                fieldError = validatePassword(value);
                // Nếu password thay đổi, cần validate lại confirmPassword
                if (updatedRequest.confirmPassword) {
                    const confirmError = validateConfirmPassword(
                        updatedRequest.confirmPassword,
                        value
                    );
                    setErrors(prev => ({ ...prev, confirmPassword: confirmError }));
                }
                break;
            case "confirmPassword":
                fieldError = validateConfirmPassword(value, updatedRequest.password);
                break;
            default:
                break;
        }

        // Cập nhật state errors
        setErrors(prev => ({ ...prev, [name]: fieldError }));
    };

    // Hiển thị màn hình xác nhận email (giữ nguyên)
    if (registrationSuccess) {
        return (
            <div className="min-h-screen bg-brand-bg-main flex items-center justify-center p-4">
                {/* Background Pattern */}
                <div className="absolute inset-0 opacity-10" style={{
                    backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%239C92AC' fill-opacity='0.05'%3E%3Cpath d='m36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")"
                }}></div>

                <div className="w-full max-w-md bg-brand-surface/90 backdrop-blur-xl rounded-theme shadow-theme-xl border-theme border-brand-border-subtle p-6">
                    <div className="text-center">
                        {/* Success Icon */}
                        <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-green-500 to-blue-500 rounded-full mb-4 shadow-lg">
                            <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                            </svg>
                        </div>

                        <h1 className="text-3xl font-bold text-brand-text-main mb-3">Đăng ký thành công!</h1>

                        <div className="bg-brand-surface-soft/50 rounded-theme border-theme border-brand-border-subtle/40 p-3 mb-4">
                            <p className="text-brand-text-muted text-sm mb-1">Email xác nhận đã được gửi đến:</p>
                            <p className="text-brand-text-main font-semibold">{authRequest.email}</p>
                        </div>

                        <div className="text-left bg-brand-surface-soft/50 rounded-theme border-theme border-brand-border-subtle/40 p-3 mb-4">
                            <h3 className="text-brand-text-main font-semibold mb-2 text-sm">Hướng dẫn xác nhận:</h3>
                            <ul className="text-brand-text-muted text-sm space-y-1">
                                <li>1. Kiểm tra hộp thư đến của bạn</li>
                                <li>2. Tìm email từ "AOV Management"</li>
                                <li>3. Nhấn vào liên kết xác nhận</li>
                                <li>4. Hoàn tất và đăng nhập</li>
                            </ul>
                        </div>
                        {/* Removed resend email button and related logic as requested */}
                        <div className="space-y-2">
                            <button
                                onClick={handleBackToRegister}
                                className="btn-outline-theme w-full py-2.5 font-medium"
                            >
                                Đăng ký email khác
                            </button>

                            <a href="/login" className="block w-full text-center text-brand-accent hover:text-brand-text-main py-2 font-medium text-sm transition-colors">
                                Về trang đăng nhập
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-brand-bg-main flex items-center justify-center p-4">

            {/* Background Pattern */}
            <div className="absolute inset-0 opacity-10" style={{
                backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%239C92AC' fill-opacity='0.05'%3E%3Cpath d='m36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")"
            }}></div>

            <div className="w-full max-w-4xl flex bg-brand-surface/90 backdrop-blur-xl rounded-theme shadow-theme-xl border-theme border-brand-border-subtle overflow-hidden">
                {/* Left Side - Register Form */}
                <div className="w-full lg:w-1/2 p-4 lg:p-6 flex flex-col justify-center">
                    <div className="max-w-md mx-auto w-full">
                        {/* Header */}
                        <div className="text-center mb-4">
                            <div
                                onClick={() => window.location.href = '/homepage'}
                                className="inline-flex items-center justify-center w-12 h-12 rounded-2xl mb-3 shadow-lg cursor-pointer hover:scale-110 transition-transform duration-200"
                            >
                                <img
                                    src="/Arenium.png"
                                    alt="Arenium Logo"
                                    className="w-full h-full object-contain"
                                />
                            </div>
                            <h1 className="text-3xl font-bold text-brand-text-main">Đăng ký tài khoản</h1>
                        </div>



                        {/* Google Login Button */}
                        <GoogleLoginButton
                            onError={setError}
                            content="Tiếp tục với Google"
                        />

                        {/* Divider */}
                        <div className="flex items-center mb-2">
                            <div className="flex-1 border-t border-brand-border-subtle/60"></div>
                            <span className="px-4 text-brand-text-muted text-sm">hoặc</span>
                            <div className="flex-1 border-t border-brand-border-subtle/60"></div>
                        </div>

                        {/* API Error Alert */}
                        {error && (
                            <div className="mb-2">
                                <Alert
                                    message={error}
                                    variant="error"
                                    title="Lỗi đăng ký"
                                />
                            </div>
                        )}

                        {/* Form Fields */}
                        <div className="space-y-3">
                            {/* Full Name Input */}
                            <div>
                                <label className="block text-brand-text-muted text-xs font-medium mb-1">
                                    Họ và tên
                                </label>
                                <input
                                    className="input-theme w-full p-4 text-sm"
                                    type="text"
                                    placeholder="Nhập họ và tên của bạn"
                                    name="name"
                                    value={authRequest.name}
                                    onChange={handleChange}
                                    tabIndex={2}
                                    autoComplete="off"
                                />
                                {errors.name && (
                                    <p className="text-red-400 text-xs mt-1">{errors.name}</p>
                                )}
                            </div>

                            {/* Email Input */}
                            <div>
                                <label className="block text-brand-text-muted text-xs font-medium mb-1">
                                    Địa chỉ Email
                                </label>
                                <input
                                    className="input-theme w-full p-4 text-sm"
                                    type="email"
                                    placeholder="Nhập email của bạn"
                                    name="email"
                                    value={authRequest.email}
                                    onChange={handleChange}
                                    tabIndex={3}
                                    autoComplete="email"
                                />
                                {errors.email && (
                                    <p className="text-red-400 text-xs mt-1">{errors.email}</p>
                                )}
                            </div>

                            {/* Password Input */}
                            <div>
                                <label className="block text-brand-text-muted text-xs font-medium mb-1">
                                    Mật khẩu
                                </label>
                                <div className="relative">
                                    <input
                                        className="input-theme w-full p-4 pr-10 text-sm"
                                        type={showPassword ? "text" : "password"}
                                        placeholder="Nhập mật khẩu của bạn"
                                        name="password"
                                        value={authRequest.password}
                                        onChange={handleChange}
                                        autoComplete="new-password"
                                        tabIndex={4}

                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-brand-text-muted hover:text-brand-text-main transition-colors"
                                        tabIndex={-1}
                                    >
                                        {showPassword ? (
                                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                                <path fillRule="evenodd" d="M3.707 2.293a1 1 0 00-1.414 1.414l14 14a1 1 0 001.414-1.414l-1.473-1.473A10.014 10.014 0 0019.542 10C18.268 5.943 14.478 3 10 3a9.958 9.958 0 00-4.512 1.074l-1.78-1.781zm4.261 4.26l1.514 1.515a2.003 2.003 0 012.45 2.45l1.514 1.514a4 4 0 00-5.478-5.478z" clipRule="evenodd" />
                                                <path d="M12.454 16.697L9.75 13.992a4 4 0 01-3.742-3.741L2.335 6.578A9.98 9.98 0 00.458 10c1.274 4.057 5.065 7 9.542 7 .847 0 1.669-.105 2.454-.303z" />
                                            </svg>
                                        ) : (
                                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                                <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                                                <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
                                            </svg>
                                        )}
                                    </button>
                                </div>
                                {errors.password && (
                                    <p className="text-red-400 text-xs mt-1">{errors.password}</p>
                                )}
                            </div>

                            {/* Confirm Password Input */}
                            <div>
                                <label className="block text-brand-text-muted text-xs font-medium mb-1">
                                    Xác nhận mật khẩu
                                </label>
                                <div className="relative">
                                    <input
                                        className="input-theme w-full p-4 pr-10 text-sm"
                                        type={showConfirmPassword ? "text" : "password"}
                                        placeholder="Nhập lại mật khẩu của bạn"
                                        name="confirmPassword"
                                        value={authRequest.confirmPassword}
                                        onChange={handleChange}
                                        autoComplete="new-password"
                                        tabIndex={5}

                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-brand-text-muted hover:text-brand-text-main transition-colors"
                                        tabIndex={-1}
                                    >
                                        {showConfirmPassword ? (
                                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                                <path fillRule="evenodd" d="M3.707 2.293a1 1 0 00-1.414 1.414l14 14a1 1 0 001.414-1.414l-1.473-1.473A10.014 10.014 0 0019.542 10C18.268 5.943 14.478 3 10 3a9.958 9.958 0 00-4.512 1.074l-1.78-1.781zm4.261 4.26l1.514 1.515a2.003 2.003 0 012.45 2.45l1.514 1.514a4 4 0 00-5.478-5.478z" clipRule="evenodd" />
                                                <path d="M12.454 16.697L9.75 13.992a4 4 0 01-3.742-3.741L2.335 6.578A9.98 9.98 0 00.458 10c1.274 4.057 5.065 7 9.542 7 .847 0 1.669-.105 2.454-.303z" />
                                            </svg>
                                        ) : (
                                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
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

                        {/* Register Button */}
                        <Button
                            title="Đăng ký"
                            className="btn-primary-theme w-full py-4 font-semibold transition-all duration-200 shadow-theme-md hover:shadow-theme-lg transform hover:-translate-y-0.5 disabled:opacity-50 disabled:transform-none mt-4 mb-4"
                            handleClick={handleRegister}
                            loading={loading}
                            tabIndex={6}
                            disabled={!!(errors.name || errors.email || errors.password || errors.confirmPassword)}
                        />

                        {/* Sign In Link */}
                        <p className="text-center text-brand-text-muted text-sm">
                            Đã có tài khoản?{" "}
                            <a tabIndex={7} href="/login" className="text-brand-accent hover:text-brand-text-main font-medium transition-colors">
                                Đăng nhập
                            </a>
                        </p>
                    </div>
                </div>

                {/* Right Side - Image - giữ nguyên */}
                <div className="hidden lg:flex lg:w-1/2 relative">
                    <div className="absolute inset-0 bg-brand-accent-soft/20 z-10"></div>
                    <img
                        src="https://res.cloudinary.com/drdm7ckas/image/upload/v1763741489/481114748_1045347137627093_4680252009671337082_n_txikvq.jpg"
                        alt="Giải đấu Liên Quân Mobile"
                        className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 z-20 flex flex-col justify-center items-center text-brand-text-main p-8">
                        <div className="text-center">
                            <h2 className="text-3xl font-bold mb-3 drop-shadow-lg">
                                Liên Quân Mobile
                            </h2>
                            <p className="text-base opacity-90 drop-shadow-md text-brand-text-muted">
                                Tham gia giải đấu đỉnh cao nhất
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Register;
