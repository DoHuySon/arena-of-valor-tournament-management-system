import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from 'react';
import { refereeApiService } from '../services/refereeApiService';
import { MatchRefereeDTO, TournamentRefereeDTO } from '../types';
import { useBracket } from './BracketContext';

type RefereeContextValue = {
    referees: TournamentRefereeDTO[];
    matchReferees: Map<number, MatchRefereeDTO>;
    isAssignDirty: boolean;
    isLoadingAssignments: boolean;
    isLoadingReferees: boolean;
    isPreviewingAssignments: boolean;
    showRefereesOnCanvas: boolean;
    toggleRefereeCanvasVisibility: (value?: boolean) => void;
    assignReferee: (matchId: number, referee: TournamentRefereeDTO | null) => void;
    unassignReferee: (matchId: number) => void;
    getMatchReferee: (matchId: number) => MatchRefereeDTO | undefined;
    reloadReferees: () => Promise<void>;
    reloadAssignments: () => Promise<void>;
    saveAssignments: () => Promise<boolean>;
    previewAssignments: () => Promise<MatchRefereeDTO[]>;
};

const RefereeContext = createContext<RefereeContextValue | undefined>(undefined);

const mapFromAssignments = (items: MatchRefereeDTO[] = []) => {
    const next = new Map<number, MatchRefereeDTO>();
    items.forEach((assignment) => {
        next.set(assignment.matchId, { ...assignment });
    });
    return next;
};

const mapToAssignmentsArray = (map: Map<number, MatchRefereeDTO>): MatchRefereeDTO[] => {
    return Array.from(map.values()).map((value) => ({ ...value }));
};

export const RefereeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { tournamentId, bracketId } = useBracket();
    const [referees, setReferees] = useState<TournamentRefereeDTO[]>([]);
    const [matchReferees, setMatchReferees] = useState<Map<number, MatchRefereeDTO>>(new Map());
    const [isAssignDirty, setIsAssignDirty] = useState(false);
    const [isLoadingAssignments, setIsLoadingAssignments] = useState(false);
    const [isLoadingReferees, setIsLoadingReferees] = useState(false);
    const [isPreviewingAssignments, setIsPreviewingAssignments] = useState(false);
    const [showRefereesOnCanvas, setShowRefereesOnCanvas] = useState(false);

    const toggleRefereeCanvasVisibility = useCallback((value?: boolean) => {
        setShowRefereesOnCanvas((prev) => (typeof value === 'boolean' ? value : !prev));
    }, []);

    const reloadReferees = useCallback(async () => {
        if (!tournamentId) {
            setReferees([]);
            return;
        }
        setIsLoadingReferees(true);
        try {
            const data = await refereeApiService.loadTournamentReferees(tournamentId);
            setReferees(data ?? []);
        } catch (error) {
            console.error('Failed to load referees:', error);
            setReferees([]);
        } finally {
            setIsLoadingReferees(false);
        }
    }, [tournamentId]);

    const reloadAssignments = useCallback(async () => {
        if (!tournamentId || !bracketId) {
            setMatchReferees(new Map());
            setIsAssignDirty(false);
            return;
        }
        setIsLoadingAssignments(true);
        try {
            const assignments = await refereeApiService.loadMatchReferees(tournamentId, bracketId);
            setMatchReferees(mapFromAssignments(assignments || []));
            setIsAssignDirty(false);
        } catch (error) {
            console.error('Failed to load match referees:', error);
            setMatchReferees(new Map());
        } finally {
            setIsLoadingAssignments(false);
        }
    }, [tournamentId, bracketId]);

    useEffect(() => {
        reloadReferees();
    }, [reloadReferees]);

    useEffect(() => {
        reloadAssignments();
    }, [reloadAssignments]);

    const assignReferee = useCallback(
        (matchId: number, referee: TournamentRefereeDTO | null) => {
            setMatchReferees((prev) => {
                const next = new Map(prev);
                if (referee) {
                    next.set(matchId, {
                        matchId,
                        tournamentRefereeId: referee.id,
                        refereeName: referee.name,
                        phoneNumber: referee.phoneNumber,
                    });
                } else {
                    next.set(matchId, {
                        matchId,
                        tournamentRefereeId: null,
                        refereeName: null,
                        phoneNumber: null,
                    });
                }
                return next;
            });
            setIsAssignDirty(true);
        },
        []
    );

    const unassignReferee = useCallback((matchId: number) => {
        setMatchReferees((prev) => {
            const next = new Map(prev);
            next.delete(matchId);
            return next;
        });
        setIsAssignDirty(true);
    }, []);

    const getMatchReferee = useCallback(
        (matchId: number) => {
            return matchReferees.get(matchId);
        },
        [matchReferees]
    );

    const saveAssignments = useCallback(async () => {
        if (!tournamentId || !bracketId) return false;
        const payload = mapToAssignmentsArray(matchReferees);
        setIsLoadingAssignments(true);
        try {
            const response = await refereeApiService.saveMatchReferees({
                tournamentId,
                bracketId,
                assignments: payload,
            });
            setMatchReferees(mapFromAssignments(response || []));
            setIsAssignDirty(false);
            return true;
        } catch (error) {
            console.error('Failed to save referee assignments:', error);
            return false;
        } finally {
            setIsLoadingAssignments(false);
        }
    }, [tournamentId, bracketId, matchReferees]);

    const previewAssignments = useCallback(async () => {
        if (!tournamentId || !bracketId) return [];
        setIsPreviewingAssignments(true);
        try {
            const response = await refereeApiService.previewMatchReferees({
                tournamentId,
                bracketId,
                assignments: mapToAssignmentsArray(matchReferees),
            });
            const previewAssignments = response?.assignments ?? [];
            if (previewAssignments.length) {
                setMatchReferees(mapFromAssignments(previewAssignments));
                setIsAssignDirty(true);
            }
            return previewAssignments;
        } catch (error) {
            console.error('Failed to preview referee assignments:', error);
            return [];
        } finally {
            setIsPreviewingAssignments(false);
        }
    }, [tournamentId, bracketId, matchReferees]);

    const value = useMemo(
        () => ({
            referees,
            matchReferees,
            isAssignDirty,
            isLoadingAssignments,
            isLoadingReferees,
            isPreviewingAssignments,
            showRefereesOnCanvas,
            toggleRefereeCanvasVisibility,
            assignReferee,
            unassignReferee,
            getMatchReferee,
            reloadReferees,
            reloadAssignments,
            saveAssignments,
            previewAssignments,
        }),
        [
            referees,
            matchReferees,
            isAssignDirty,
            isLoadingAssignments,
            isLoadingReferees,
            isPreviewingAssignments,
            showRefereesOnCanvas,
            toggleRefereeCanvasVisibility,
            assignReferee,
            unassignReferee,
            getMatchReferee,
            reloadReferees,
            reloadAssignments,
            saveAssignments,
            previewAssignments,
        ]
    );

    return <RefereeContext.Provider value={value}>{children}</RefereeContext.Provider>;
};

export const useReferee = () => {
    const context = useContext(RefereeContext);
    if (!context) {
        throw new Error('useReferee must be used within RefereeProvider');
    }
    return context;
};

