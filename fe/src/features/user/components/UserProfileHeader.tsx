import { useAuth } from "../../../context/AuthContext";

export default function UserProfileHeader() {
    const { user } = useAuth();

    return (
        <div className="p-5 text-center border-b border-theme bg-brand-surface-soft/60 rounded-theme shadow-theme-sm">
            <div className="w-20 h-20 mx-auto mb-4 overflow-hidden border-2 border-brand-accent/50 rounded-full bg-brand-bg-main/60">
                <img
                    src={user?.avatar_url || "/images/user/owner.jpg"}
                    alt="user avatar"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                        console.error("Failed to load avatar:", user?.avatar_url);
                        const target = e.target as HTMLImageElement;
                        target.onerror = null; // Prevent infinite loop
                        target.src = "/images/user/owner.jpg";
                    }}
                />
            </div>
            <h3 className="text-lg font-semibold text-brand-text-main mb-1">
                {user?.name || "Tên người dùng"}
            </h3>
            <p className="text-sm text-brand-text-muted">
                {user?.email || "Email người dùng"}
            </p>
        </div>
    );
}