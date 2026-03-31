import React, { createContext, useContext, useState, useMemo, useCallback, useEffect } from 'react';
import {
    AutoPublishConfigPayload,
    BracketTree,
    BracketTreeNode,
    Team,
    BracketPhase,
    ValidationResult,
} from '../types';
import { Schedule } from '../types/schedule.types';
import {
    validateBracketTree,
    summarizeValidation,
    flattenTreeToMatches,
    cloneTree,
} from '../services';
import { bracketApiService } from '../services/bracketApiService';
import {
    subscribeBracketAutoPublish,
    subscribeScheduleAutoPublish,
    connectBracketWebSocket,
} from '../utils/bracketWebSocket';
import { useAuth } from '../../../context/AuthContext';
import { useMatchLive } from './MatchLiveContext';
import { toast } from 'react-toastify';

export type TournamentStatus =
    | 'PLANNING'
    | 'UPCOMING'
    | 'REGISTRATION_OPEN'
    | 'REGISTRATION_CLOSE'
    | 'ONGOING'
    | 'FINISHED'
    | 'CANCELLED';

// Danh sách status cho phép xem và làm việc với bracket
const BRACKET_VIEWABLE_STATUSES: TournamentStatus[] = [
    'REGISTRATION_CLOSE',
    'ONGOING',
    'FINISHED',
];

// Helper function để check status có thể xem bracket
const canViewBracketByStatus = (status: TournamentStatus | null): boolean => {
    return status !== null && BRACKET_VIEWABLE_STATUSES.includes(status);
};

type BracketContextValue = {
    tree: BracketTree | null;
    poolTeams: Team[];
    phase: BracketPhase;
    isBracketPublished: boolean;
    isLockedBracketVersion: boolean;
    isSchedulePublished: boolean;
    setIsBracketPublished: (published: boolean) => void;
    setIsLockedBracketVersion: (locked: boolean) => void;
    setIsSchedulePublished: (published: boolean) => void;
    bracketId: number | null;
    tournamentId: number | null;
    tournamentStatus: TournamentStatus | null;
    validation: Map<number, ValidationResult>;
    schedules: Map<number, Schedule>;
    setSchedules: React.Dispatch<React.SetStateAction<Map<number, Schedule>>>;
    currentVersionId: number | null;
    currentScheduleVersionId: number | null;
    matches: any[];
    errors: string[];
    warnings: string[];
    statistics: {
        totalMatches: number;
        totalRounds: number;
        byeCount: number;
        estimatedDuration: string;
    } | null;
    bracketAutoPublishAt: string | null;
    scheduleAutoPublishAt: string | null;
    bracketAutoPublishStatus: string | null;
    scheduleAutoPublishStatus: string | null;
    bracketAutoPublishMessage: string | null;
    scheduleAutoPublishMessage: string | null;

    setTree: (tree: BracketTree | null) => void;
    setPoolTeams: (teams: Team[]) => void;
    setPhase: (phase: BracketPhase) => void;
    setTournamentId: (id: number | null) => void;
    setTournamentStatus: (status: TournamentStatus | null) => void;
    validateTree: () => void;
    findMatchById: (matchId: number) => BracketTreeNode | null;
    updateMatchInTree: (matchId: number, updates: Partial<BracketTreeNode>) => void;
    replaceBracketState: (
        data: {
            tree: BracketTree | null;
            poolTeams?: Team[];
        }
    ) => void;
    isTournamentOngoing: () => boolean;
    hasUnsavedChanges: boolean;
    saveBracketState: (bracketId: number) => Promise<void>;
    setCurrentVersionId: React.Dispatch<React.SetStateAction<number | null>>;
    setCurrentScheduleVersionId: React.Dispatch<React.SetStateAction<number | null>>;
    markBracketDirty: () => void;
    resetBracketDirty: () => void;
    updateAutoPublishConfig: (payload: AutoPublishConfigPayload) => Promise<void>;
    reloadMetadata: (tournamentId?: number) => Promise<void>;

    // Helper methods cho access control
    canViewBracket: () => boolean;
    canEditBracket: () => boolean;
    isLiveMode: () => boolean;
    isArchiveMode: () => boolean;
};

// tạo context
const BracketContext = createContext<BracketContextValue | undefined>(undefined);

type BracketProviderProps = {
    children: React.ReactNode;
    tournamentId?: number;
    initialStatus?: TournamentStatus | null;
};

// provider
export const BracketProvider: React.FC<BracketProviderProps> = ({ children, tournamentId, initialStatus }) => {
    const { user } = useAuth();
    const { matchLiveStates } = useMatchLive(); // ✅ Get match live states from WebSocket
    const [tree, setTree] = useState<BracketTree | null>(null);
    const [poolTeams, setPoolTeams] = useState<Team[]>([]);
    const [phase, setPhase] = useState<BracketPhase>('EDITING_BRACKET');
    const [isBracketPublished, setIsBracketPublished] = useState(false);
    const [isLockedBracketVersion, setIsLockedBracketVersion] = useState(false);
    const [isSchedulePublished, setIsSchedulePublished] = useState(false);
    const [bracketId, setBracketId] = useState<number | null>(null);
    const [tournamentIdState, setTournamentIdState] = useState<number | null>(tournamentId ?? null);
    const [tournamentStatus, setTournamentStatus] = useState<TournamentStatus | null>(initialStatus ?? null);
    const [validation, setValidation] = useState<Map<number, ValidationResult>>(new Map());
    const [schedules, setSchedules] = useState<Map<number, Schedule>>(new Map());
    const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
    const markBracketDirty = useCallback(() => setHasUnsavedChanges(true), []);
    const resetBracketDirty = useCallback(() => setHasUnsavedChanges(false), []);
    const [currentVersionId, setCurrentVersionId] = useState<number | null>(null);
    const [currentScheduleVersionId, setCurrentScheduleVersionId] = useState<number | null>(null);
    const [bracketAutoPublishAt, setBracketAutoPublishAt] = useState<string | null>(null);
    const [scheduleAutoPublishAt, setScheduleAutoPublishAt] = useState<string | null>(null);
    const [bracketAutoPublishStatus, setBracketAutoPublishStatus] = useState<string | null>(null);
    const [scheduleAutoPublishStatus, setScheduleAutoPublishStatus] = useState<string | null>(null);
    const [bracketAutoPublishMessage, setBracketAutoPublishMessage] = useState<string | null>(null);
    const [scheduleAutoPublishMessage, setScheduleAutoPublishMessage] = useState<string | null>(null);

    // Sync tournamentId từ props
    useEffect(() => {
        if (tournamentId !== undefined) {
            setTournamentIdState(tournamentId ?? null);
        }
    }, [tournamentId]);

    // Sync initialStatus từ props
    useEffect(() => {
        if (initialStatus !== undefined) {
            setTournamentStatus(initialStatus);
        }
    }, [initialStatus]);

    const applyMetadataFromResponse = useCallback((metadata: any) => {
        if (!metadata) return;
        if (metadata.phase) {
            setPhase(metadata.phase);
        }
        if (metadata.bracketId !== undefined && metadata.bracketId !== null) {
            setBracketId(metadata.bracketId);
        }
        if (metadata.currentVersionId !== undefined) {
            setCurrentVersionId((prev) => {
                if (prev === metadata.currentVersionId) return prev;
                return metadata.currentVersionId ?? null;
            });
        }
        if (metadata.currentScheduleVersionId !== undefined) {
            setCurrentScheduleVersionId((prev) => {
                if (prev === metadata.currentScheduleVersionId) return prev;
                return metadata.currentScheduleVersionId ?? null;
            });
        }
        if (metadata.isBracketPublished !== undefined) {
            setIsBracketPublished(Boolean(metadata.isBracketPublished));
        }
        if (metadata.isLockedBracketVersion !== undefined) {
            setIsLockedBracketVersion(Boolean(metadata.isLockedBracketVersion));
        }
        if (metadata.isSchedulePublished !== undefined) {
            setIsSchedulePublished(Boolean(metadata.isSchedulePublished));
        }
        if ('bracketAutoPublishAt' in metadata) {
            setBracketAutoPublishAt(metadata.bracketAutoPublishAt ?? null);
        }
        if ('scheduleAutoPublishAt' in metadata) {
            setScheduleAutoPublishAt(metadata.scheduleAutoPublishAt ?? null);
        }
        if ('bracketAutoPublishStatus' in metadata) {
            setBracketAutoPublishStatus(metadata.bracketAutoPublishStatus ?? null);
        }
        if ('scheduleAutoPublishStatus' in metadata) {
            setScheduleAutoPublishStatus(metadata.scheduleAutoPublishStatus ?? null);
        }
        if ('bracketAutoPublishMessage' in metadata) {
            setBracketAutoPublishMessage(metadata.bracketAutoPublishMessage ?? null);
        }
        if ('scheduleAutoPublishMessage' in metadata) {
            setScheduleAutoPublishMessage(metadata.scheduleAutoPublishMessage ?? null);
        }
    }, []);

    const loadInitialBracket = useCallback(async (currentTournamentId: number | null, currentStatus: TournamentStatus | null) => {
        try {
            if (!currentTournamentId) {
                setTree(null);
                setPoolTeams([]);
                setPhase('EDITING_BRACKET');
                setBracketId(null);
                setCurrentVersionId(null);
                setCurrentScheduleVersionId(null);
                setIsBracketPublished(false);
                setIsLockedBracketVersion(false);
                setIsSchedulePublished(false);
                setBracketAutoPublishAt(null);
                setScheduleAutoPublishAt(null);
                setBracketAutoPublishStatus(null);
                setScheduleAutoPublishStatus(null);
                setBracketAutoPublishMessage(null);
                setScheduleAutoPublishMessage(null);
                resetBracketDirty();
                return;
            }

            // Kiểm tra status trước - không load gì nếu status không hợp lệ
            if (!canViewBracketByStatus(currentStatus)) {
                console.log('[BracketContext] Tournament chưa đóng đăng ký, skip loading bracket data');
                setTree(null);
                setPoolTeams([]);
                resetBracketDirty();
                return;
            }

            // Chỉ load metadata khi status hợp lệ
            const metadata = await bracketApiService.loadBracketFromTournament(currentTournamentId);

            if (metadata) {
                applyMetadataFromResponse(metadata);
            }

            // Version sẽ được load bởi useEffect riêng
            resetBracketDirty();
        } catch (error) {
            console.error('Failed to load bracket data:', error);
        }
    }, [applyMetadataFromResponse, resetBracketDirty]);

    const reloadMetadata = useCallback(async (tournamentId?: number) => {
        const idToUse = tournamentId || tournamentIdState;
        if (!idToUse) return;

        try {
            const metadata = await bracketApiService.loadBracketFromTournament(idToUse);
            applyMetadataFromResponse(metadata);
        } catch (error) {
            console.error('[BracketContext] Failed to reload metadata:', error);
            throw error;
        }
    }, [tournamentIdState, applyMetadataFromResponse]);

    // Load bracket data khi tournamentId hoặc status thay đổi
    useEffect(() => {
        loadInitialBracket(tournamentIdState, tournamentStatus);
    }, [tournamentIdState, tournamentStatus, loadInitialBracket]);

    // Subscribe to WebSocket auto publish events + live match events
    useEffect(() => {
        if (!tournamentIdState) return;

        if (user?.id) {
            connectBracketWebSocket(user.id.toString());
        }

        const unsubscribeBracket = subscribeBracketAutoPublish(tournamentIdState, (event) => {
            setBracketAutoPublishStatus(event.status);
            setBracketAutoPublishMessage(event.message || null);

            if (event.status === 'SUCCESS') {
                // Delay để đảm bảo database đã được cập nhật
                setTimeout(() => {
                    reloadMetadata(event.tournamentId)
                        .then(() => {
                            toast.success(event.message || 'Bracket đã được tự động công bố');
                        })
                        .catch((error) => {
                            console.error('[BracketContext] Failed to reload metadata after auto publish:', error);
                            toast.success(event.message || 'Bracket đã được tự động công bố');
                        });
                }, 1000);
            } else if (event.status === 'FAILED') {
                toast.error(event.message || 'Tự động công bố bracket thất bại');
            } else if (event.status === 'PENDING') {
                toast.info(event.message || 'Đang chờ tự động công bố bracket...');
            }
        });

        const unsubscribeSchedule = subscribeScheduleAutoPublish(tournamentIdState, (event) => {
            setScheduleAutoPublishStatus(event.status);
            setScheduleAutoPublishMessage(event.message || null);

            if (event.status === 'SUCCESS') {
                // Delay để đảm bảo database đã được cập nhật
                setTimeout(() => {
                    reloadMetadata(event.tournamentId)
                        .then(() => {
                            // Tạm thời reset currentScheduleVersionId để trigger reload trong ScheduleContext
                            // Sau đó set lại để đảm bảo schedule data được reload
                            setCurrentScheduleVersionId((prev) => {
                                if (prev) {
                                    // Reset và set lại để trigger reload
                                    setTimeout(() => setCurrentScheduleVersionId(prev), 100);
                                    return null;
                                }
                                return prev;
                            });
                            toast.success(event.message || 'Lịch đấu đã được tự động công bố');
                        })
                        .catch((error) => {
                            console.error('[BracketContext] Failed to reload metadata after auto publish:', error);
                            toast.success(event.message || 'Lịch đấu đã được tự động công bố');
                        });
                }, 1000);
            } else if (event.status === 'FAILED') {
                toast.error(event.message || 'Tự động công bố lịch đấu thất bại');
            } else if (event.status === 'PENDING') {
                toast.info(event.message || 'Đang chờ tự động công bố lịch đấu...');
            }
        });

        return () => {
            unsubscribeBracket();
            unsubscribeSchedule();
        };
    }, [tournamentIdState, reloadMetadata, user?.id]);

    // Load version data khi currentVersionId thay đổi
    useEffect(() => {
        // Guard: Không load version nếu tournament chưa đóng đăng ký
        if (!canViewBracketByStatus(tournamentStatus)) {
            setTree(null);
            setPoolTeams([]);
            return;
        }

        if (!currentVersionId || !tournamentIdState) {
            // Reset state nếu không có version
            setTree(null);
            setPoolTeams([]);
            resetBracketDirty();
            return;
        }

        let cancelled = false;

        const loadVersionData = async () => {
            try {
                const result = await bracketApiService.loadVersion(
                    currentVersionId,
                    tournamentIdState
                );

                if (!cancelled) {
                    // Update tree và poolTeams
                    // QUAN TRỌNG: Không set currentVersionId ở đây (tránh loop)
                    setTree(result.tree);
                    setPoolTeams(result.poolTeams);
                    resetBracketDirty();
                    // bracketConfig sẽ được update trong ConfigContext khi cần
                }
            } catch (error) {
                if (!cancelled) {
                    console.error('Failed to load version data:', error);
                }
            }
        };

        loadVersionData();

        return () => {
            cancelled = true;
        };
    }, [currentVersionId, tournamentIdState, tournamentStatus, resetBracketDirty]);

    // tính toán

    // làm phẳng tree thành matches, merge với live states nếu có
    const matches = useMemo(() => {
        if (!tree) return [];
        const baseMatches = flattenTreeToMatches(tree);

        // merge live overrides from matchLiveStates
        return baseMatches.map((m) => {
            const live = matchLiveStates[m.id] || {};
            return {
                ...m,
                ...live,
            };
        });
    }, [tree, matchLiveStates]);

    // Sync validation Map with live state errors/warnings
    useEffect(() => {
        Object.entries(matchLiveStates).forEach(([matchId, liveState]) => {
            if (liveState.errors || liveState.warnings) {
                setValidation((prev) => {
                    const next = new Map(prev);
                    const matchIdNum = parseInt(matchId);
                    const existing = next.get(matchIdNum);

                    // Convert arrays to single string (join multiple errors/warnings)
                    const errorStr = liveState.errors?.length ? liveState.errors.join('; ') : existing?.error;
                    const warningStr = liveState.warnings?.length ? liveState.warnings.join('; ') : existing?.warning;

                    if (errorStr || warningStr) {
                        next.set(matchIdNum, {
                            error: errorStr,
                            warning: warningStr,
                        });
                    }
                    return next;
                });
            }
        });
    }, [matchLiveStates]);

    // errors & warnings
    const { errors, warnings } = useMemo(() => {
        return summarizeValidation(new Map(Array.from(validation.entries()).map(([key, value]) => [key.toString(), value])));
    }, [validation]);

    // statistics
    const statistics = useMemo(() => {
        if (!tree) return null;

        const totalMatches = matches.length;
        const totalRounds = tree.totalRounds;
        const byeCount = tree.byeCount;

        // logic tính khoảng thời gian dự tính (tạm thời để bo3, 20p 1 trận thì 60 min/match)
        const totalMinutes = totalMatches * 60;
        const hours = Math.floor(totalMinutes / 60);
        const minutes = totalMinutes % 60;
        const estimatedDuration = `${hours}h ${minutes}m`;

        return {
            totalMatches,
            totalRounds,
            byeCount,
            estimatedDuration,
        };
    }, [tree, matches]);

    // validate tree
    const validateTree = useCallback(() => {
        if (!tree) {
            setValidation(new Map());
            return;
        }

        const results = validateBracketTree(tree, undefined, tournamentStatus);
        setValidation(results);
    }, [tree, tournamentStatus]);

    // tự động validate khi tree thay đổi
    React.useEffect(() => {
        validateTree();
    }, [tree, validateTree]);

    // tìm match by id
    const findMatchById = useCallback(
        (matchId: number): BracketTreeNode | null => {
            if (!tree) return null;

            const findNode = (node: BracketTreeNode | null | undefined): BracketTreeNode | null => {
                if (!node) return null;
                if (node.id === matchId) return node;
                return findNode(node.leftChild) || findNode(node.rightChild);
            };

            return findNode(tree.root);
        },
        [tree]
    );

    // cập nhật match trong tree
    const updateMatchInTree = useCallback(
        (matchId: number, updates: Partial<BracketTreeNode>) => {
            if (!tree) return;

            // clone tree để đảm bảo immutability
            const clonedTree = cloneTree(tree);

            // helper func tìm và update node
            const updateNode = (node: BracketTreeNode | null | undefined): BracketTreeNode | null => {
                if (!node) return null;

                // nếu đây là node cần update
                if (node.id === matchId) {
                    return { ...node, ...updates };
                }

                // tiếp tục tìm trong children
                return {
                    ...node,
                    leftChild: updateNode(node.leftChild) || undefined,
                    rightChild: updateNode(node.rightChild) || undefined,
                };
            };

            // cập nhật tree
            const updatedRoot = updateNode(clonedTree.root);
            if (!updatedRoot) return;

            // nếu có winner được set, propagate lên parent match
            // khi tournament  running phase, thg BE sẽ xử lý auto propagation
            // chỉ propagate khi tournament chưa bắt đầu (editing phase)
            if (
                updates.winnerId !== undefined &&
                updates.winnerId !== null &&
                tournamentStatus !== 'ONGOING'
            ) {
                // Tìm parent node của match hiện tại trong tree đã được update
                const findParentNode = (
                    root: BracketTreeNode,
                    childId: number
                ): BracketTreeNode | null => {
                    // Kiểm tra root có phải là parent không
                    if (root.leftChild?.id === childId || root.rightChild?.id === childId) {
                        return root;
                    }

                    // Tìm trong left subtree
                    if (root.leftChild) {
                        const found = findParentNode(root.leftChild, childId);
                        if (found) return found;
                    }

                    // Tìm trong right subtree
                    if (root.rightChild) {
                        const found = findParentNode(root.rightChild, childId);
                        if (found) return found;
                    }

                    return null;
                };

                // Tìm match đã được update để lấy winner team
                const findUpdatedMatch = (
                    root: BracketTreeNode,
                    matchId: number
                ): BracketTreeNode | null => {
                    if (root.id === matchId) return root;
                    if (root.leftChild) {
                        const found = findUpdatedMatch(root.leftChild, matchId);
                        if (found) return found;
                    }
                    if (root.rightChild) {
                        const found = findUpdatedMatch(root.rightChild, matchId);
                        if (found) return found;
                    }
                    return null;
                };

                const updatedMatch = findUpdatedMatch(updatedRoot, matchId);
                const parent = findParentNode(updatedRoot, matchId);

                if (updatedMatch && parent) {
                    // Xác định winner team từ updated match
                    const winnerTeam =
                        updatedMatch.teamA?.id === updates.winnerId
                            ? updatedMatch.teamA
                            : updatedMatch.teamB?.id === updates.winnerId
                                ? updatedMatch.teamB
                                : null;

                    if (winnerTeam) {
                        // Xác định vị trí team trong parent match dựa trên child position
                        // leftChild cho teamA, rightChild cho teamB
                        const isLeftChild = parent.leftChild?.id === matchId;
                        const isRightChild = parent.rightChild?.id === matchId;

                        // gán winner team cho parent match
                        if (isLeftChild) {
                            parent.teamA = { ...winnerTeam };
                        } else if (isRightChild) {
                            parent.teamB = { ...winnerTeam };
                        }
                        if (parent.state === 'waiting') {
                            parent.state = 'pending';
                        }

                    }
                }
            }

            // cập nhật dom state tree
            setTree({
                ...clonedTree,
                root: updatedRoot,
            });
            markBracketDirty();
        },
        [tree, tournamentStatus]
    );

    const replaceBracketState = useCallback(
        (data: { tree: BracketTree | null; poolTeams?: Team[] }) => {
            setTree(data.tree);

            if ('poolTeams' in data) {
                setPoolTeams(data.poolTeams ?? []);
            }
        },
        []
    );

    // hàm kiểm tra tournament đang running
    const isTournamentOngoing = useCallback(() => {
        return tournamentStatus === 'ONGOING';
    }, [tournamentStatus]);

    // lưu state bracket
    const saveBracketState = useCallback(async (bracketId: number) => {
        if (!tree) return;

        const schedulesArray = Array.from(schedules.values());
        await bracketApiService.saveBracketState(
            tournamentIdState ?? undefined,
            bracketId,
            {
                tree,
                schedules: schedulesArray,
            }
        );

        resetBracketDirty();
    }, [tree, schedules, tournamentIdState]);

    const updateAutoPublishConfig = useCallback(
        async (payload: AutoPublishConfigPayload) => {
            if (!tournamentIdState) {
                throw new Error('Missing tournamentId');
            }
            try {
                const metadata = await bracketApiService.setAutoPublishConfig(
                    tournamentIdState,
                    payload
                );
                applyMetadataFromResponse(metadata);
            } catch (error) {
                console.error('Failed to update auto publish config:', error);
                throw error;
            }
        },
        [tournamentIdState, applyMetadataFromResponse]
    );

    // Helper methods cho access control
    const canViewBracket = useCallback(() => {
        return canViewBracketByStatus(tournamentStatus);
    }, [tournamentStatus]);

    const canEditBracket = useCallback(() => {
        // Chỉ edit được khi REGISTRATION_CLOSE và bracket chưa publish
        return tournamentStatus === 'REGISTRATION_CLOSE' && !isBracketPublished;
    }, [tournamentStatus, isBracketPublished]);

    const isLiveMode = useCallback(() => {
        return tournamentStatus === 'ONGOING';
    }, [tournamentStatus]);

    const isArchiveMode = useCallback(() => {
        return tournamentStatus === 'FINISHED';
    }, [tournamentStatus]);

    const value = useMemo(
        () => ({
            // trạng thái
            tree,
            poolTeams,
            phase,
            bracketId,
            tournamentId: tournamentIdState,
            tournamentStatus,
            validation,
            schedules,
            setSchedules,
            currentVersionId,
            currentScheduleVersionId,
            isBracketPublished,
            isLockedBracketVersion,
            isSchedulePublished,
            bracketAutoPublishAt,
            scheduleAutoPublishAt,
            bracketAutoPublishStatus,
            scheduleAutoPublishStatus,
            bracketAutoPublishMessage,
            scheduleAutoPublishMessage,

            // tính toán
            matches,
            errors,
            warnings,
            statistics,

            // hàm xử lý
            setTree,
            setPoolTeams,
            setPhase,
            setTournamentId: setTournamentIdState,
            setTournamentStatus,
            validateTree,
            findMatchById,
            updateMatchInTree,
            replaceBracketState,
            isTournamentOngoing,
            hasUnsavedChanges,
            saveBracketState,
            setCurrentVersionId,
            setCurrentScheduleVersionId,
            markBracketDirty,
            resetBracketDirty,
            setIsBracketPublished,
            setIsLockedBracketVersion,
            setIsSchedulePublished,
            updateAutoPublishConfig,
            reloadMetadata,

            // Helper methods cho access control
            canViewBracket,
            canEditBracket,
            isLiveMode,
            isArchiveMode,
        }),
        [
            tree,
            poolTeams,
            phase,
            bracketId,
            tournamentIdState,
            tournamentStatus,
            validation,
            schedules,
            setSchedules,
            currentVersionId,
            currentScheduleVersionId,
            matches,
            errors,
            warnings,
            statistics,
            isBracketPublished,
            isLockedBracketVersion,
            isSchedulePublished,
            bracketAutoPublishAt,
            scheduleAutoPublishAt,
            bracketAutoPublishStatus,
            scheduleAutoPublishStatus,
            bracketAutoPublishMessage,
            scheduleAutoPublishMessage,
            validateTree,
            findMatchById,
            updateMatchInTree,
            replaceBracketState,
            isTournamentOngoing,
            hasUnsavedChanges,
            saveBracketState,
            setCurrentVersionId,
            setCurrentScheduleVersionId,
            markBracketDirty,
            resetBracketDirty,
            setIsBracketPublished,
            setIsLockedBracketVersion,
            setIsSchedulePublished,
            updateAutoPublishConfig,
            reloadMetadata,
            canViewBracket,
            canEditBracket,
            isLiveMode,
            isArchiveMode,
        ]
    );

    return <BracketContext.Provider value={value}>{children}</BracketContext.Provider>;
};

export const useBracket = () => {
    const context = useContext(BracketContext);
    if (!context) {
        throw new Error('useBracket must be used within BracketProvider');
    }
    return context;
};