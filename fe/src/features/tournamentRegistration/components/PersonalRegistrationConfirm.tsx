import { useState } from "react";
import tournamentRegistrationService from "../services/tournamentRegistrationService";
import PositionSelector from "./PositionSelector";

type PositionKey = "TOP" | "JUNGLE" | "MID" | "ADC" | "SUPPORT" | "ALL";

interface PositionSelection {
    mainPosition: PositionKey | null;
    subPosition: PositionKey | null;
}

interface PersonalRegistrationConfirmProps {
    tournamentId: number;
    onBack?: () => void;
    onConfirm?: () => void;
    onClose: () => void;
    userId: number | null;
    isOpen?: boolean;
    onSuccess?: () => void;
}

export default function PersonalRegistrationConfirm({
    tournamentId,
    onBack,
    onConfirm,
    onClose,
    userId,
    isOpen,
    onSuccess,
}: PersonalRegistrationConfirmProps) {
    const [isLoading, setIsLoading] = useState(false);
    const [positionSelection, setPositionSelection] = useState<PositionSelection>({
        mainPosition: null,
        subPosition: null
    });
    const [description, setDescription] = useState("");

    const MAX_DESCRIPTION_LENGTH = 120;

    const handleDescriptionChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        // Không cho nhập toàn dấu cách và giới hạn ký tự
        let value = e.target.value;
        // Loại bỏ nếu toàn là space
        if (/^\s*$/.test(value)) value = "";
        // Giới hạn ký tự
        if (value.length > MAX_DESCRIPTION_LENGTH) value = value.slice(0, MAX_DESCRIPTION_LENGTH);
        setDescription(value);
    };

    const handleConfirm = async () => {
        if (!positionSelection.mainPosition) return;

        setIsLoading(true);
        try {
            const payload = {
                tournamentId,
                userId,
                mainPosition: positionSelection.mainPosition,
                subPosition: positionSelection.subPosition,
                description: description || "Tham gia cá nhân",
            };
            await tournamentRegistrationService.registerForPersonal(payload);
            if (onSuccess) {
                onSuccess();
            } else if (onConfirm) {
                onConfirm();
            }
        } catch (error) {
            console.error("Registration failed:", error);
        } finally {
            setIsLoading(false);
        }
    };

    // Kiểm tra xem có thể submit không
    const canSubmit = positionSelection.mainPosition;

    if (isOpen === false) return null;

    const content = (
        <div className="relative bg-[#0b1426] rounded-none shadow-2xl max-w-2xl mx-auto h-full flex flex-col">
            {/* Header với LoL/MOBA theme */}
            <div className="relative border-b border-[#c8aa6e]/30 bg-[#0b1426] p-6">
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 z-20 p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded transition-colors"
                >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>

                <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-[#010a13] border border-[#c8aa6e] rounded flex items-center justify-center">
                        <svg className="w-5 h-5 text-[#c8aa6e]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                    </div>
                    <div>
                        <h2 className="text-[10px] text-[#c8aa6e] font-bold uppercase tracking-widest mb-0.5">Đăng Ký Cá Nhân</h2>
                        <h1 className="text-xl text-[#f0e6d2] font-bold tracking-wide">Tham Gia Giải Đấu</h1>
                    </div>
                </div>
            </div>

            {/* Content area */}
            <div className="flex-1 overflow-y-auto bg-[#09101f] p-6"
                style={{
                    scrollbarWidth: 'thin',
                    scrollbarColor: 'rgba(200, 170, 110, 0.3) transparent'
                }}>
                <div className="space-y-4">
                    {/* Position Selector */}
                    <PositionSelector
                        value={positionSelection}
                        onChange={setPositionSelection}
                    />

                    {/* Description Input */}
                    <div className="border border-[#c8aa6e]/20 bg-[#0b1426]/50 rounded p-4">
                        <label className="flex items-center gap-2 text-xs font-bold text-[#c8aa6e] mb-3 uppercase tracking-wider">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                            Giới Thiệu Bản Thân
                            <span className="text-[10px] text-slate-500 font-normal normal-case">(tùy chọn)</span>
                        </label>
                        <textarea
                            value={description}
                            onChange={handleDescriptionChange}
                            className="w-full p-3 rounded bg-[#010a13] border border-[#c8aa6e]/20
                            text-[#f0e6d2] placeholder-slate-600 resize-none
                            focus:outline-none focus:border-[#c8aa6e] focus:ring-1 focus:ring-[#c8aa6e]/50
                            transition-all duration-200 text-sm"
                            rows={3}
                            maxLength={MAX_DESCRIPTION_LENGTH}
                            placeholder="Chia sẻ về bản thân: rank, kinh nghiệm, phong cách chơi..."
                        />
                        <div className="mt-2 flex items-center justify-between text-xs">
                            <span className="text-slate-500">✨ Giúp các đội hiểu rõ hơn về bạn</span>
                            <span className="text-[#c8aa6e] font-semibold">{description.length}/{MAX_DESCRIPTION_LENGTH}</span>
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-3 justify-end pt-4 border-t border-[#c8aa6e]/10 mt-6">
                        <button
                            onClick={onBack}
                            className="px-6 py-2.5 rounded border border-slate-600 text-slate-300
                            bg-slate-800/50 hover:bg-slate-700/50 hover:border-slate-500
                            transition-all duration-200 font-semibold text-sm uppercase tracking-wide"
                        >
                            ← Quay Lại
                        </button>

                        <button
                            onClick={handleConfirm}
                            disabled={isLoading || !canSubmit}
                            className={`px-6 py-2.5 rounded font-bold transition-all duration-200 text-sm uppercase tracking-wide
                            ${isLoading || !canSubmit
                                    ? "bg-slate-700 border border-slate-600 text-slate-500 cursor-not-allowed"
                                    : "bg-[#c8aa6e] hover:bg-[#d4b76e] text-[#010a13] border border-[#d4b76e] shadow-lg hover:shadow-[#c8aa6e]/50"
                                }`}
                        >
                            {isLoading ? (
                                <div className="flex items-center gap-2">
                                    <div className="w-4 h-4 border-2 border-[#010a13]/30 border-t-[#010a13] rounded-full animate-spin" />
                                    Đang Xử Lý...
                                </div>
                            ) : (
                                <span className="flex items-center gap-2">
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                    Xác Nhận Đăng Ký
                                </span>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );

    // If isOpen is provided, wrap in modal backdrop
    if (isOpen !== undefined) {
        return (
            <div
                className="fixed inset-0 z-[70] flex items-center justify-center p-0"
                onClick={(e) => {
                    if (e.target === e.currentTarget) {
                        onClose();
                    }
                }}
            >
                {/* Backdrop */}
                <div className="absolute inset-0 bg-black/80 backdrop-blur-xs" />

                {/* Modal content - Full screen */}
                <div
                    className="w-full h-full bg-[#09101f] border-none overflow-hidden flex flex-col"
                    onClick={(e) => e.stopPropagation()}
                >
                    {content}
                </div>
            </div>
        );
    }

    // Otherwise return plain content for use in existing modals
    return content;
}
