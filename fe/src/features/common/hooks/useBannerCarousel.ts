import { useState, useEffect, useCallback } from 'react';

interface UseBannerCarouselReturn {
    currentIndex: number;
    goToNext: () => void;
    goToPrevious: () => void;
    goToIndex: (index: number) => void;
}

/**
 * Custom hook to manage banner carousel state and auto-rotation
 * @param totalBanners - Total number of banners
 * @param autoPlayInterval - Auto-rotation interval in milliseconds (default: 5000ms)
 */
export const useBannerCarousel = (
    totalBanners: number,
    autoPlayInterval: number = 5000
): UseBannerCarouselReturn => {
    const [currentIndex, setCurrentIndex] = useState(0);

    const goToNext = useCallback(() => {
        setCurrentIndex((prevIndex) =>
            prevIndex === totalBanners - 1 ? 0 : prevIndex + 1
        );
    }, [totalBanners]);

    const goToPrevious = useCallback(() => {
        setCurrentIndex((prevIndex) =>
            prevIndex === 0 ? totalBanners - 1 : prevIndex - 1
        );
    }, [totalBanners]);

    const goToIndex = useCallback((index: number) => {
        setCurrentIndex(index);
    }, []);

    // Auto-rotation effect
    useEffect(() => {
        if (totalBanners <= 1) return;

        const timer = setInterval(() => {
            goToNext();
        }, autoPlayInterval);

        return () => clearInterval(timer);
    }, [totalBanners, autoPlayInterval, goToNext]);

    return {
        currentIndex,
        goToNext,
        goToPrevious,
        goToIndex
    };
};
