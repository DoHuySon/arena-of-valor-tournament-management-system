import React from "react";

interface RegistrationTypeSelectionProps {
    onSelect: (type: "personal" | "team") => void;
    onClose: () => void;
}

export default function RegistrationTypeSelection({ onSelect, onClose }: RegistrationTypeSelectionProps) {
    const handleKey = (e: React.KeyboardEvent, type: "personal" | "team") => {
        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onSelect(type);
        }
    };

    const Card = ({ img, title, subtitle, type }: { img: string; title: string; subtitle?: string; type: "personal" | "team" }) => (
        <button
            onClick={() => onSelect(type)}
            onKeyDown={(e) => handleKey(e, type)}
            role="button"
            tabIndex={0}
            className="relative h-100 rounded overflow-hidden border-2 border-[#c8aa6e]/30 hover:border-[#c8aa6e] bg-[#0b1426] cursor-pointer"
            aria-label={title}
        >
            {/* Background Image - Fixed opacity, no hover effects */}
            <img
                src={img}
                alt=""
                className="absolute inset-0 w-full h-full object-cover opacity-50"
            />
            {/* Gradient Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#010a13] via-[#010a13]/60 to-transparent" />

            {/* Content */}
            <div className="absolute inset-0 flex flex-col justify-end p-8">
                <h3 className="text-2xl font-bold text-[#c8aa6e] mb-2 uppercase tracking-wide">{title}</h3>
                {subtitle && (
                    <p className="text-xs text-[#f0e6d2]/80 uppercase tracking-wide font-medium">
                        {subtitle}
                    </p>
                )}
                <div className="mt-4 flex items-center gap-2 text-[#c8aa6e]">
                    <span className="text-xs font-bold uppercase tracking-wider">Chọn hình thức này</span>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                </div>
            </div>
        </button>
    );

    return (
        <div className="relative bg-[#0b1426] border border-[#c8aa6e]/30 rounded p-8 max-w-4xl mx-auto">
            <button
                onClick={onClose}
                className="absolute top-4 right-4 z-10 p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded transition-colors"
            >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>

            <div className="mb-8 text-center">
                <h1 className="text-2xl text-[#f0e6d2] font-bold tracking-wide">Chọn hình thức đăng ký tham gia</h1>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card img="/personal.png" title="Cá nhân" subtitle="Chờ được mời hoặc chủ động xin vào các đội" type="personal" />
                <Card img="/team.png" title="Đội" subtitle="Xây dựng đội để tham gia giải đấu" type="team" />
            </div>
        </div>
    );
}
