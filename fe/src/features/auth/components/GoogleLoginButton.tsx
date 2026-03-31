import { useGoogleLogin } from "@react-oauth/google";
import React, { useState } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../../../context/AuthContext";
import authService from "../services/authService";

interface GoogleLoginButtonProps {
    onSuccess?: () => void;
    onError?: (error: string) => void;
    disabled?: boolean;
    content?: string;
}

const GoogleLoginButton: React.FC<GoogleLoginButtonProps> = ({
    onSuccess,
    onError,
    disabled,
    content,
}) => {
    const [isLoading, setIsLoading] = useState(false);
    const { login: authLogin } = useAuth();
    const navigate = useNavigate();

    const handleGoogleSuccess = async (tokenResponse: any) => {
        try {
            setIsLoading(true);

            // Gửi access token lên backend để xác thực
            const response = await authService.googleLogin(tokenResponse.access_token);
            console.log("Google login response:", response.data);

            const { accessToken, refreshToken, needSetPassword } = response.data.data;
            console.log("needSetPassword:", needSetPassword);

            await authLogin(accessToken, refreshToken);

            // Nếu cần set password (Google user mới), chuyển đến trang set-password
            if (needSetPassword) {
                console.log("Redirecting to /set-password");
                navigate("/set-password");
                return;
            }

            // Gọi callback nếu có
            if (onSuccess) {
                onSuccess();
            } else {
                // Mặc định chuyển về trang chủ
                navigate("/");
            }
        } catch (err: any) {
            console.error("Google login error:", err);
            const errorMessage = err.response?.data?.message || "Đăng nhập Google thất bại. Vui lòng thử lại.";
            if (onError) {
                onError(errorMessage);
            }
        } finally {
            setIsLoading(false);
        }
    };

    const handleGoogleError = () => {
        if (onError) {
            onError("Đăng nhập Google thất bại. Vui lòng thử lại.");
        }
    };

    const login = useGoogleLogin({
        onSuccess: handleGoogleSuccess,
        onError: handleGoogleError,
        flow: 'implicit',
    });

    return (
        <button
            tabIndex={1}
            onClick={() => login()}
            disabled={disabled || isLoading}
            className="btn-outline-theme w-full flex items-center justify-center gap-3 py-3 px-4 font-medium transition-all duration-200 mb-6 shadow-theme-md hover:shadow-theme-lg transform hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed relative bg-brand-surface-soft/60 hover:bg-brand-surface-soft"
        >
            {isLoading ? (
                <>
                    <svg className="text-brand-text-main animate-spin" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"
                        width="24" height="24">
                        <path
                            d="M32 3C35.8083 3 39.5794 3.75011 43.0978 5.20749C46.6163 6.66488 49.8132 8.80101 52.5061 11.4939C55.199 14.1868 57.3351 17.3837 58.7925 20.9022C60.2499 24.4206 61 28.1917 61 32C61 35.8083 60.2499 39.5794 58.7925 43.0978C57.3351 46.6163 55.199 49.8132 52.5061 52.5061C49.8132 55.199 46.6163 57.3351 43.0978 58.7925C39.5794 60.2499 35.8083 61 32 61C28.1917 61 24.4206 60.2499 20.9022 58.7925C17.3837 57.3351 14.1868 55.199 11.4939 52.5061C8.801 49.8132 6.66487 46.6163 5.20749 43.0978C3.7501 39.5794 3 35.8083 3 32C3 28.1917 3.75011 24.4206 5.2075 20.9022C6.66489 17.3837 8.80101 14.1868 11.4939 11.4939C14.1868 8.80099 17.3838 6.66487 20.9022 5.20749C24.4206 3.7501 28.1917 3 32 3L32 3Z"
                            stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" className="text-brand-text-muted"></path>
                        <path
                            d="M32 3C36.5778 3 41.0906 4.08374 45.1692 6.16256C49.2477 8.24138 52.7762 11.2562 55.466 14.9605C58.1558 18.6647 59.9304 22.9531 60.6448 27.4748C61.3591 31.9965 60.9928 36.6232 59.5759 40.9762"
                            stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" className="text-brand-text-main">
                        </path>
                    </svg>
                    <span>Đang tiếp tục với Google...</span>
                </>
            ) : (
                <>
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                        <path
                            fill="#4285F4"
                            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                        />
                        <path
                            fill="#34A853"
                            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                        />
                        <path
                            fill="#FBBC05"
                            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                        />
                        <path
                            fill="#EA4335"
                            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                        />
                    </svg>
                    {content || "Tiếp tục với Google"}
                </>
            )}
        </button>
    );
};

export default GoogleLoginButton;
