
import axiosInstance from "../../../api/axios";

const authService = {
    login: (email: string, password: string) => {
        return axiosInstance.post("/api/auth/login", { email, password });
    },

    register: (email: string, password: string, name?: string) => {
        return axiosInstance.post("/api/auth/register", { email, password, name });
    },

    verifyEmail: (token: string) => {
        return axiosInstance.post(`/api/auth/verify-email?token=${token}`);
    },

    getEmailByToken: (token: string) => {
        return axiosInstance.get(`/api/auth/email-by-token?token=${token}`);
    },

    me: () => {
        return axiosInstance.get("/api/users/me");
    },

    logout: (accessToken: string) => {
        return axiosInstance.post("/api/auth/logout", {
            Headers: { Authorization: `Bearer ${accessToken}` }
        });
    },

    forgotPassword: (email: string) => {
        return axiosInstance.post("/api/auth/forgot-password", { email });
    },

    resetPassword: (token: string, newPassword: string) => {
        return axiosInstance.post("/api/auth/reset-password", { token, newPassword });
    },

    getEmailByResetToken: (token: string) => {
        return axiosInstance.get(`/api/auth/email-by-reset-token?token=${token}`);
    },

    googleLogin: (accessToken: string) => {
        return axiosInstance.post("/api/auth/google", { accessToken });
    },

    setRefereePassword: (token: string, password: string, confirmPassword: string) => {
        return axiosInstance.post("/api/auth/set-referee-password", { token, password, confirmPassword });
    },

    // Set password cho Google user mới
    setPassword: (password: string, confirmPassword: string) => {
        return axiosInstance.post("/api/auth/set-password", { password, confirmPassword });
    },
};

export default authService;
