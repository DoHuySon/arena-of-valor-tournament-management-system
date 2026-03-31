// src/context/AuthContext.tsx
import React, { createContext, useContext, useEffect, useState } from "react";
import { clearAuthToken } from "../api/axios";
import authService from "../features/auth/services/authService";

// ---- User type ----
type IdentityCard = {
    number: string;
    issueDate: string;
    issuePlace: string;
    frontImage: string;
    backImage: string;
};

type StudentCard = {
    image: string;
};

export type User = {
    id: string;
    name: string;
    role: string;
    email: string;
    avatar_url: string;
    phone?: string;
    gender?: "male" | "female" | "other" | "";
    birthDate?: string;
    identityCard?: IdentityCard;
    studentCard?: StudentCard;
    isBanned?: boolean;
    banReason?: string;
    banStartDate?: string;
    banEndDate?: string;
    bankName?: string;
    bankAccountNumber?: string;
    bankAccountOwnerName?: string;
};

type AuthContextType = {
    user: User | null;
    setUser: (user: User | null) => void;
    login: (accessToken: string, refreshToken?: string) => Promise<void>;
    logout: () => void;
    fetchMe: (accessToken: string) => Promise<User | null>;
    loading: boolean;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    const saveUser = (user: User | null) => {
        setUser(user);
        if (user) {
            localStorage.setItem("user", JSON.stringify(user));
        } else {
            localStorage.removeItem("user");
        }
    };

    // Hàm fetchMe: lấy thông tin user từ API /me
    const fetchMe = async (accessToken: string): Promise<User | null> => {
        try {
            localStorage.setItem("accessToken", accessToken);
            const res = await authService.me();
            const data = res.data.data;

            // Log kiểm tra dữ liệu từ API
            console.log("API Response:", res.data);

            // Xử lý avatar_url
            const avatarUrl = data.avatarUrl || data.avatar_url || "/images/user/owner.jpg";

            // Tạo user object với các trường đầy đủ
            const user: User = {
                id: data.id,
                name: data.name,
                role: typeof data.role === 'string' ? data.role : (data.role?.name || 'PLAYER'),
                email: data.email,
                avatar_url: avatarUrl,
                phone: data.phoneNumber || "",
                gender: data.gender ? data.gender.toLowerCase() : "",
                birthDate: data.dateOfBirth || "",
                identityCard: {
                    number: data.identityCard || "",
                    issueDate: data.identityCardIssueDate || "",
                    issuePlace: data.identityCardIssuePlace || "",
                    frontImage: data.identityCardFrontImage || "",
                    backImage: data.identityCardBackImage || ""
                },
                studentCard: {
                    image: data.studentCardImage || ""
                },
                bankName: data.bankName || "",
                bankAccountNumber: data.bankAccountNumber || "",
                bankAccountOwnerName: data.bankAccountOwnerName || ""
            };

            console.log("Processed User:", user);

            saveUser(user);
            return user;
        } catch (err) {
            console.error("Error in fetchMe:", err);
            return null;
        }
    };

    const login = async (accessToken: string, refreshToken?: string) => {
        localStorage.setItem("accessToken", accessToken);
        if (refreshToken) localStorage.setItem("refreshToken", refreshToken);
        await fetchMe(accessToken);
    };

    const logout = () => {
        // Clear axios headers and localStorage tokens
        clearAuthToken();

        // Clear all user-specific localStorage data (team selections, etc.)
        const keysToRemove: string[] = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && (key.startsWith('lastTeamId_') || key.includes('_user_'))) {
                keysToRemove.push(key);
            }
        }
        keysToRemove.forEach(key => localStorage.removeItem(key));

        saveUser(null);
    };

    useEffect(() => {
        const savedUser = localStorage.getItem("user");
        const token = localStorage.getItem("accessToken");
        if (savedUser) {
            setUser(JSON.parse(savedUser));
            setLoading(false);
        } else if (token) {
            fetchMe(token).then(() => setLoading(false));
        } else {
            setLoading(false);
        }
    }, []);

    return (
        <AuthContext.Provider value={{ user, setUser: saveUser, login, logout, fetchMe, loading }}>
            {children}
        </AuthContext.Provider>
    );
};

// Hook tiện dụng
export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) throw new Error("useAuth must be used within an AuthProvider");
    return context;
};
