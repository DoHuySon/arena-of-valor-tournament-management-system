import React, { useEffect, useState } from "react";

const Forbidden: React.FC = () => {
    const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
    const [shields, setShields] = useState<Array<{ id: number; x: number; y: number; delay: number }>>([]);
    const [isShaking, setIsShaking] = useState(false);

    useEffect(() => {
        // Tạo shield particles
        const newShields = Array.from({ length: 15 }, (_, i) => ({
            id: i,
            x: Math.random() * 100,
            y: Math.random() * 100,
            delay: Math.random() * 3,
        }));
        setShields(newShields);

        // Shake effect khi load
        setIsShaking(true);
        setTimeout(() => setIsShaking(false), 500);

        // Track mouse position
        const handleMouseMove = (e: MouseEvent) => {
            setMousePosition({
                x: (e.clientX / window.innerWidth - 0.5) * 15,
                y: (e.clientY / window.innerHeight - 0.5) * 15,
            });
        };

        window.addEventListener("mousemove", handleMouseMove);
        return () => window.removeEventListener("mousemove", handleMouseMove);
    }, []);

    const handleGoHome = () => {
        window.location.href = "/";
    };

    const handleGoBack = () => {
        window.history.back();
    };

    return (
        <div className="min-h-screen bg-brand-bg-main flex items-center justify-center p-4 relative overflow-hidden">
            {/* Warning Pattern Background */}
            <div className="absolute inset-0 opacity-10">
                <div className="absolute inset-0" style={{
                    backgroundImage: `repeating-linear-gradient(
                        45deg,
                        transparent,
                        transparent 10px,
                        var(--color-error-500) 10px,
                        var(--color-error-500) 11px
                    )`,
                }} />
            </div>

            {/* Animated Shield Particles */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                {shields.map((shield) => (
                    <div
                        key={shield.id}
                        className="absolute opacity-20 animate-shield-float"
                        style={{
                            left: `${shield.x}%`,
                            top: `${shield.y}%`,
                            animationDelay: `${shield.delay}s`,
                            animationDuration: `${4 + Math.random() * 2}s`,
                        }}
                    >
                        <svg className="w-8 h-8 text-brand-accent" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M12,1L3,5V11C3,16.55 6.84,21.74 12,23C17.16,21.74 21,16.55 21,11V5L12,1M12,7C13.4,7 14.8,8.6 14.8,10V11.5C15.4,11.5 16,12.4 16,13V16C16,17.4 15.4,18 14.8,18H9.2C8.6,18 8,17.4 8,16V13C8,12.4 8.6,11.5 9.2,11.5V10C9.2,8.6 10.6,7 12,7M12,8.2C11.2,8.2 10.5,8.7 10.5,10V11.5H13.5V10C13.5,8.7 12.8,8.2 12,8.2Z" />
                        </svg>
                    </div>
                ))}
            </div>

            {/* Warning Glow Effects */}
            <div
                className="absolute top-1/3 left-1/3 w-72 h-72 rounded-full bg-red-500/20 blur-3xl animate-pulse"
                style={{
                    transform: `translate(${mousePosition.x * 0.4}px, ${mousePosition.y * 0.4}px)`,
                }}
            />
            <div
                className="absolute bottom-1/3 right-1/3 w-80 h-80 rounded-full bg-orange-500/15 blur-3xl animate-pulse"
                style={{
                    animationDelay: "1s",
                    transform: `translate(${-mousePosition.x * 0.3}px, ${-mousePosition.y * 0.3}px)`,
                }}
            />

            {/* Lock Icon - Floating */}
            <div className="absolute top-10 left-10 opacity-10 animate-float">
                <svg className="w-24 h-24 text-red-500" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M18,8A2,2 0 0,1 20,10V20A2,2 0 0,1 18,22H6C4.89,22 4,21.1 4,20V10C4,8.89 4.89,8 6,8H7V6A5,5 0 0,1 12,1A5,5 0 0,1 17,6V8H18M12,3A3,3 0 0,0 9,6V8H15V6A3,3 0 0,0 12,3Z" />
                </svg>
            </div>

            <div className="relative z-10 w-full max-w-2xl mx-auto text-center">
                {/* Shield Icon with Pulsing Effect */}
                <div className={`inline-flex items-center justify-center w-24 h-24 mb-8 relative group ${isShaking ? 'animate-shake' : ''}`}>
                    <div className="absolute inset-0 rounded-full bg-red-500/30 blur-xl group-hover:blur-2xl transition-all duration-300 animate-pulse" />
                    <div className="relative inline-flex items-center justify-center w-24 h-24 rounded-full bg-gradient-to-br from-red-500/80 to-orange-500/80 border-2 border-red-500/50 shadow-[0_0_40px_rgba(239,68,68,0.5)]">
                        <svg className="w-12 h-12 text-white" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M12,1L3,5V11C3,16.55 6.84,21.74 12,23C17.16,21.74 21,16.55 21,11V5L12,1M12,7C13.4,7 14.8,8.6 14.8,10V11.5C15.4,11.5 16,12.4 16,13V16C16,17.4 15.4,18 14.8,18H9.2C8.6,18 8,17.4 8,16V13C8,12.4 8.6,11.5 9.2,11.5V10C9.2,8.6 10.6,7 12,7M12,8.2C11.2,8.2 10.5,8.7 10.5,10V11.5H13.5V10C13.5,8.7 12.8,8.2 12,8.2Z" />
                        </svg>
                    </div>
                </div>

                {/* Error Code with Warning Effect */}
                <h1
                    className="text-9xl font-bold mb-8 relative inline-block"
                    style={{
                        transform: `translate(${mousePosition.x * 0.08}px, ${mousePosition.y * 0.08}px)`,
                    }}
                >
                    <span className="bg-gradient-to-r from-red-500 via-orange-500 to-red-600 bg-clip-text text-transparent drop-shadow-[0_0_25px_rgba(239,68,68,0.6)] animate-pulse">
                        403
                    </span>
                    {/* Warning Flash Effect */}
                    <span className="absolute inset-0 bg-gradient-to-r from-red-500 via-orange-500 to-red-600 bg-clip-text text-transparent opacity-0 animate-warning-flash">
                        403
                    </span>
                </h1>

                {/* Main Message */}
                <h2 className="text-4xl font-bold text-brand-text-main mb-6 drop-shadow-lg animate-fade-in">
                    Truy Cập Bị Từ Chối
                </h2>

                {/* Gaming-themed description */}
                <div className="bg-brand-surface/80 backdrop-blur-xl rounded-theme border-theme border-red-500/30 p-6 mb-8 shadow-theme-lg animate-slide-up">
                    <p className="text-xl text-brand-text-main mb-4">
                        Bạn không có quyền truy cập vào khu vực này! 🛡️
                    </p>
                    <p className="text-brand-text-muted">
                        Vùng đất này dành riêng cho những chiến binh có thẩm quyền đặc biệt.
                        Hãy liên hệ với quản trị viên nếu bạn nghĩ đây là nhầm lẫn.
                    </p>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row gap-4 justify-center mb-8">
                    {/* Back to Home */}
                    <button
                        onClick={handleGoHome}
                        className="btn-primary-theme inline-flex items-center justify-center gap-3 py-4 px-8 font-semibold transition-all duration-200 shadow-theme-lg hover:shadow-[0_0_30px_rgba(239,68,68,0.5)] transform hover:-translate-y-0.5 hover:scale-105"
                        style={{
                            backgroundColor: 'rgba(239, 68, 68, 0.9)',
                            borderColor: 'rgba(239, 68, 68, 0.5)',
                        }}
                    >
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L9 5.414V17a1 1 0 102 0V5.414l5.293 5.293a1 1 0 001.414-1.414l-7-7z" />
                        </svg>
                        Về Trang Chủ
                    </button>

                    {/* Go Back */}
                    <button
                        onClick={handleGoBack}
                        className="btn-outline-theme inline-flex items-center justify-center gap-3 py-4 px-8 font-medium transition-all duration-200 hover:bg-red-500/10 hover:border-red-500/50 hover:scale-105"
                        style={{
                            borderColor: 'rgba(239, 68, 68, 0.4)',
                            color: 'rgba(239, 68, 68, 0.9)',
                        }}
                    >
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
                        </svg>
                        Quay Lại
                    </button>
                </div>

                {/* Footer */}
                <div className="mt-8 text-center">
                    <p className="text-brand-text-muted text-sm">
                        &copy; {new Date().getFullYear()} Liên Quân Mobile Tournament
                    </p>
                </div>
            </div>

            <style>{`
                @keyframes float {
                    0%, 100% { transform: translateY(0px) rotate(0deg); }
                    25% { transform: translateY(-15px) rotate(5deg); }
                    50% { transform: translateY(-30px) rotate(-5deg); }
                    75% { transform: translateY(-15px) rotate(3deg); }
                }
                @keyframes shield-float {
                    0%, 100% { transform: translateY(0px) translateX(0px) rotate(0deg); opacity: 0.2; }
                    25% { transform: translateY(-25px) translateX(10px) rotate(90deg); opacity: 0.3; }
                    50% { transform: translateY(-50px) translateX(-10px) rotate(180deg); opacity: 0.2; }
                    75% { transform: translateY(-25px) translateX(5px) rotate(270deg); opacity: 0.3; }
                }
                @keyframes shake {
                    0%, 100% { transform: translateX(0); }
                    10%, 30%, 50%, 70%, 90% { transform: translateX(-5px); }
                    20%, 40%, 60%, 80% { transform: translateX(5px); }
                }
                @keyframes warning-flash {
                    0%, 100% { opacity: 0; }
                    50% { opacity: 0.8; }
                }
                @keyframes fade-in {
                    from { opacity: 0; transform: translateY(10px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                @keyframes slide-up {
                    from { opacity: 0; transform: translateY(20px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .animate-float { animation: float 6s ease-in-out infinite; }
                .animate-shield-float { animation: shield-float 6s ease-in-out infinite; }
                .animate-shake { animation: shake 0.5s ease-in-out; }
                .animate-warning-flash { animation: warning-flash 2s ease-in-out infinite; }
                .animate-fade-in { animation: fade-in 0.8s ease-out; }
                .animate-slide-up { animation: slide-up 1s ease-out 0.2s both; }
            `}</style>
        </div>
    );
};

export default Forbidden;
