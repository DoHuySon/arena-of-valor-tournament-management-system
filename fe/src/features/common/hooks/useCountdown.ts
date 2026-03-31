import { useState, useEffect } from 'react';

interface UseCountdownReturn {
    daysLeft: number | null;
    hoursLeft: number | null;
    minutesLeft: number | null;
    secondsLeft: number | null;
    isExpired: boolean;
}

/**
 * Custom hook to calculate countdown to a specific date
 * Updates every second for real-time countdown
 */
export const useCountdown = (targetDate: string | null | undefined): UseCountdownReturn => {
    const [timeRemaining, setTimeRemaining] = useState<number>(0);

    useEffect(() => {
        if (!targetDate) {
            setTimeRemaining(0);
            return;
        }

        const calculateTimeRemaining = () => {
            const target = new Date(targetDate).getTime();
            const now = new Date().getTime();
            const remaining = target - now;
            setTimeRemaining(remaining > 0 ? remaining : 0);
        };

        // Calculate immediately
        calculateTimeRemaining();

        // Update every second
        const interval = setInterval(calculateTimeRemaining, 1000);

        return () => clearInterval(interval);
    }, [targetDate]);

    if (!targetDate || timeRemaining <= 0) {
        return {
            daysLeft: null,
            hoursLeft: null,
            minutesLeft: null,
            secondsLeft: null,
            isExpired: true
        };
    }

    const daysLeft = Math.floor(timeRemaining / (1000 * 60 * 60 * 24));
    const hoursLeft = Math.floor((timeRemaining % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutesLeft = Math.floor((timeRemaining % (1000 * 60 * 60)) / (1000 * 60));
    const secondsLeft = Math.floor((timeRemaining % (1000 * 60)) / 1000);

    return {
        daysLeft,
        hoursLeft,
        minutesLeft,
        secondsLeft,
        isExpired: false
    };
};
