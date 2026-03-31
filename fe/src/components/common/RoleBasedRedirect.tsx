import { Navigate } from "react-router";
import { useAuth } from "../../context/AuthContext";

const RoleBasedRedirect: React.FC = () => {
    const { user, loading } = useAuth();

    // Show loading while checking authentication
    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    // Redirect based on user role
    switch (user.role) {
        case "ADMIN":
            return <Navigate to="/admin-dashboard" replace />;
        case "TOURNAMENT_LEADER":
            return <Navigate to="/tournament-dashboard" replace />;
        case "REFEREE":
            return <Navigate to="/referee/work" replace />;
        case "PLAYER":
            return <Navigate to="/homepage" replace />;
        default:
            return <Navigate to="/homepage" replace />;
    }
};

export default RoleBasedRedirect;