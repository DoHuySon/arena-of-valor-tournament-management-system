// features/bracket/providers/BracketProviders.tsx

import React from 'react';
import {
    BracketProvider,
    UIProvider,
    ConfigProvider,
    HistoryProvider,
    ScheduleProvider,
    RefereeProvider,
    MatchLiveProvider,
    TournamentStatus,
} from '../contexts';

type BracketProvidersProps = {
    children: React.ReactNode;
    tournamentId?: number;
    initialStatus?: TournamentStatus | null;
};
// bọc mấy cái context vào để có thể sử dụng trong các component
export const BracketProviders: React.FC<BracketProvidersProps> = ({ children, tournamentId, initialStatus }) => {
    return (
        <MatchLiveProvider tournamentId={tournamentId || 0}>
            <BracketProvider tournamentId={tournamentId} initialStatus={initialStatus}>
                <ScheduleProvider>
                    <RefereeProvider>
                        <UIProvider>
                            <ConfigProvider tournamentId={tournamentId}>
                                <HistoryProvider>
                                    {children}
                                </HistoryProvider>
                            </ConfigProvider>
                        </UIProvider>
                    </RefereeProvider>
                </ScheduleProvider>
            </BracketProvider>
        </MatchLiveProvider>
    );
};