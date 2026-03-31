import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';

interface UseTournamentRegistrationReturn {
    isOpen: boolean;
    selectedTournamentId: number | null;
    openRegistration: (tournamentId: number) => void;
    closeRegistration: () => void;
    handleView: (tournamentId: number) => void;
    handleRegister: (tournamentId: number) => void;
}

/**
 * Custom hook to manage tournament registration modal and navigation
 */
export const useTournamentRegistration = (): UseTournamentRegistrationReturn => {
    const [isOpen, setIsOpen] = useState(false);
    const [selectedTournamentId, setSelectedTournamentId] = useState<number | null>(null);
    const { user } = useAuth();
    const navigate = useNavigate();

    const openRegistration = useCallback((tournamentId: number) => {
        setSelectedTournamentId(tournamentId);
        setIsOpen(true);
    }, []);

    const closeRegistration = useCallback(() => {
        setIsOpen(false);
        setSelectedTournamentId(null);
    }, []);

    const handleView = useCallback((tournamentId: number) => {
        navigate(`/tournaments/${tournamentId}`);
    }, [navigate]);

    const handleRegister = useCallback((tournamentId: number) => {
        if (!user) {
            navigate('/login');
            return;
        }
        openRegistration(tournamentId);
    }, [user, navigate, openRegistration]);

    return {
        isOpen,
        selectedTournamentId,
        openRegistration,
        closeRegistration,
        handleView,
        handleRegister
    };
};
