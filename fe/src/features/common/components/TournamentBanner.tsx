import React from 'react';

interface TournamentBannerProps {
    title: string;
    bannerImage?: string;
    startDate?: string;
    endDate: string;
    formatDate: (date: string) => string;
    tournamentId?: number;
    onFavorite?: (id: number) => void;
    isFavorited?: boolean;
}

/**
 * Tournament banner component with animated title overlay
 * Features gradient overlay and shimmer text animation
 */
export const TournamentBanner: React.FC<TournamentBannerProps> = ({
    title,
    bannerImage,
    startDate,
    endDate,
    formatDate,
    tournamentId,
    onFavorite,
    isFavorited = false
}) => {
    return (
        <>
            <div className="relative h-56 md:h-64 overflow-hidden rounded-lg mb-3">
                <img
                    src={bannerImage}
                    alt={title}
                    className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />

                {/* Favorite Button */}
                {tournamentId && onFavorite && (
                    <button
                        onClick={() => onFavorite(tournamentId)}
                        className="absolute top-4 right-4 p-3 bg-black/50 backdrop-blur-sm rounded-full hover:bg-black/70 transition-all group z-10"
                        title={isFavorited ? "Bỏ quan tâm" : "Quan tâm giải đấu"}
                    >
                        <svg
                            className="w-6 h-6 text-pink-500 group-hover:scale-110 transition-transform"
                            fill={isFavorited ? "currentColor" : "none"}
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                            />
                        </svg>
                    </button>
                )}
                <div className="absolute inset-0 flex items-center justify-center px-4">
                    <div className="text-center text-white">
                        <h1 className="text-2xl md:text-4xl lg:text-5xl font-black mb-2 uppercase tracking-wider animate-[fadeInScale_1s_ease-out,shimmerText_3s_ease-in-out_infinite] hover:scale-105 transition-transform duration-300">
                            {title}
                        </h1>
                        <p className="text-sm md:text-base opacity-90 drop-shadow-lg animate-[slideUp_1s_ease-out_0.3s_both]">
                            Từ ngày {startDate} đến {formatDate(endDate)}
                        </p>
                    </div>
                </div>

            </div>

            <style>{`
                @keyframes fadeInScale {
                    0% {
                        opacity: 0;
                        transform: scale(0.8);
                    }
                    100% {
                        opacity: 1;
                        transform: scale(1);
                    }
                }

                @keyframes shimmerText {
                    0%, 100% {
                        text-shadow:
                            0 0 20px rgba(255, 255, 255, 0.8),
                            0 0 40px rgba(255, 255, 255, 0.4),
                            0 0 60px rgba(255, 255, 255, 0.2);
                    }
                    50% {
                        text-shadow:
                            0 0 30px rgba(255, 255, 100, 1),
                            0 0 60px rgba(255, 255, 100, 0.6),
                            0 0 90px rgba(255, 255, 100, 0.3);
                    }
                }

                @keyframes slideUp {
                    0% {
                        opacity: 0;
                        transform: translateY(20px);
                    }
                    100% {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }
            `}</style>
        </>
    );
};
