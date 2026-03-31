import React, { createContext, useContext, useState, ReactNode } from 'react';

interface TournamentHeaderData {
    id: number;
    title: string;
    status: 'UPCOMING' | 'REGISTRATION_OPEN' | 'REGISTRATION_CLOSE' | 'ONGOING' | 'FINISHED';
    endDate?: string;
    registrationCloseDate?: string;
    registeredTeamsCount?: number;
    numberOfTeam: number;
    maxTeams?: number;
    isRegistered?: boolean;
    isCheckingStatus?: boolean;
    isCancelling?: boolean;
    hasAcceptedInvitation?: boolean;
    hasPendingInvitation?: boolean;
    onRegister?: () => void;
    onCancelRegistration?: () => void; 
}

interface TournamentHeaderContextType {
    tournamentData: TournamentHeaderData | null;
    setTournamentData: (data: TournamentHeaderData | null) => void;
}

const TournamentHeaderContext = createContext<TournamentHeaderContextType | undefined>(undefined);

export const TournamentHeaderProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [tournamentData, setTournamentData] = useState<TournamentHeaderData | null>(null);

    return (
        <TournamentHeaderContext.Provider value={{ tournamentData, setTournamentData }}>
            {children}
        </TournamentHeaderContext.Provider>
    );
};

export const useTournamentHeader = () => {
    const context = useContext(TournamentHeaderContext);
    if (context === undefined) {
        throw new Error('useTournamentHeader must be used within a TournamentHeaderProvider');
    }
    return context;
};
