import React from 'react';
import { FaChevronLeft, FaChevronRight } from 'react-icons/fa';

interface BannerCarouselProps {
    banners: string[];
    currentIndex: number;
    onNext: () => void;
    onPrevious: () => void;
    onIndexChange: (index: number) => void;
}

/**
 * Banner carousel component with navigation controls and indicators
 */
export const BannerCarousel: React.FC<BannerCarouselProps> = ({
    banners,
    currentIndex,
    onNext,
    onPrevious,
    onIndexChange
}) => {
    if (banners.length === 0) return null;

    const currentBanner = banners[currentIndex];

    return (
        <div className="relative w-full mb-12 rounded-3xl overflow-hidden shadow-2xl border border-white/20 bg-white/10 backdrop-blur-xl">
            {/* Current banner image */}
            <img
                src={currentBanner}
                alt="Tournament banner"
                className="w-full h-64 sm:h-80 md:h-96 object-cover"
            />

            {/* Previous button */}
            <button
                onClick={onPrevious}
                className="absolute left-4 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/70 text-white p-3 rounded-full shadow-lg transition"
                aria-label="Previous banner"
            >
                <FaChevronLeft size={22} />
            </button>

            {/* Next button */}
            <button
                onClick={onNext}
                className="absolute right-4 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/70 text-white p-3 rounded-full shadow-lg transition"
                aria-label="Next banner"
            >
                <FaChevronRight size={22} />
            </button>

            {/* Carousel indicators */}
            <div className="absolute bottom-4 left-0 right-0 flex justify-center space-x-2">
                {banners.map((_, index) => (
                    <button
                        key={index}
                        onClick={() => onIndexChange(index)}
                        className={`w-3 h-3 rounded-full transition-all duration-300 ${
                            index === currentIndex ? "bg-white" : "bg-white/50"
                        }`}
                        aria-label={`Go to banner ${index + 1}`}
                    />
                ))}
            </div>
        </div>
    );
};
