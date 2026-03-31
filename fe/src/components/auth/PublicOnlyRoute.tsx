// src/components/auth/PublicOnlyRoute.tsx
import { Navigate, Outlet } from "react-router";
import { useAuth } from "../../context/AuthContext";

/**
 * PublicOnlyRoute - Ngược lại với ProtectedRoute
 * Chỉ cho phép user CHƯA đăng nhập truy cập (login, register, forgot-password, ...)
 * User đã đăng nhập sẽ được redirect về trang chính
 */
const PublicOnlyRoute: React.FC = () => {
    const { user, loading } = useAuth();

    // Show loading while checking authentication
    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
            </div>
        );
    }

    // Nếu đã đăng nhập, redirect về trang chính (RoleBasedRedirect sẽ xử lý tiếp)
    if (user) {
        return <Navigate to="/" replace />;
    }

    // Chưa đăng nhập - cho phép truy cập
    return <Outlet />;
};

export default PublicOnlyRoute;
