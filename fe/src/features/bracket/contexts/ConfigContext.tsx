import React, { createContext, useContext, useState, useMemo, useCallback, useEffect } from 'react';
import {
    BracketConfig,
    BracketVersion,
    Team,
} from '../types';
import { bracketApiService } from '../services';
import { assignTemporaryIds } from '../services/bracketTreeService';
import { useBracket } from './BracketContext';

// context type
type ConfigContextValue = {
    // state
    bracketConfig: BracketConfig | null;
    versions: BracketVersion[];
    selectedVersion: BracketVersion | null;
    isLoading: boolean;
    error: string | null;
    availableTeams: Team[];

    // hàm xử lý
    updateConfig: (config: Partial<BracketConfig>) => void;
    setVersions: (versions: BracketVersion[]) => void;
    selectVersion: (version: BracketVersion | null) => void;
    previewBracket: (config: BracketConfig, versionId?: number) => Promise<void>;
    saveBracket: (config: BracketConfig) => Promise<void>;
    updateVersion: (versionId: number, config: BracketConfig) => Promise<void>;
    loadVersions: () => Promise<void>;
    loadVersion: (versionId: number) => Promise<void>;
    loadAvailableTeams: () => Promise<void>;
    setCurrentBracketVersion: (bracketVersionId: number) => Promise<void>;
};


// tạo context
const ConfigContext = createContext<ConfigContextValue | undefined>(undefined);

type ConfigProviderProps = {
    children: React.ReactNode;
    tournamentId?: number;
};

// provider
export const ConfigProvider: React.FC<ConfigProviderProps> = ({ children, tournamentId }) => {
    // truy cập BracketContext để update tree
    const {
        replaceBracketState,
        tree,
        poolTeams,
        tournamentId: contextTournamentId,
        setCurrentVersionId,
        currentVersionId,
        markBracketDirty,
        resetBracketDirty,
        reloadMetadata,
    } = useBracket();
    const effectiveTournamentId = tournamentId ?? contextTournamentId ?? null;

    // trạng thái
    const [bracketConfig, setBracketConfig] = useState<BracketConfig | null>(null);
    const [versions, setVersions] = useState<BracketVersion[]>([]);
    const [selectedVersion, setSelectedVersion] = useState<BracketVersion | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [availableTeams, setAvailableTeams] = useState<Team[]>([]);
    const [lastLoadedConfigVersionId, setLastLoadedConfigVersionId] = useState<number | null>(null);

    // hàm xử lý

    const updateConfig = useCallback((config: Partial<BracketConfig>) => {
        setBracketConfig((prev) => (prev ? { ...prev, ...config } : null));
    }, []);

    const selectVersion = useCallback((version: BracketVersion | null) => {
        setSelectedVersion(version);
    }, []);


    // load versions từ API, tạo empty draft nếu cần - chỉ dùng cho dropdown
    const loadVersions = useCallback(async (options?: { silent?: boolean }) => {
        if (!effectiveTournamentId) {
            return;
        }

        const shouldShowLoading = !options?.silent;
        if (shouldShowLoading) {
            setIsLoading(true);
        }
        setError(null);
        try {
            // 1. Load versions list từ API (chỉ metadata)
            let loadedVersions = await bracketApiService.loadVersions(effectiveTournamentId);

            setVersions(loadedVersions);
        } catch (err: any) {
            setError(err.message || 'Failed to load versions');
            console.error('Load versions error:', err);
        } finally {
            if (shouldShowLoading) {
                setIsLoading(false);
            }
        }
    }, [effectiveTournamentId]);

    // Update bracketConfig khi currentVersionId thay đổi từ metadata
    // (khi BracketContext load version data, cần sync bracketConfig)
    // Guard: chỉ load nếu version thay đổi và chưa được load từ loadVersion
    useEffect(() => {
        if (!currentVersionId || !effectiveTournamentId) {
            return;
        }

        // Guard: nếu đã load config cho version này rồi, không load lại
        if (lastLoadedConfigVersionId === currentVersionId) {
            return;
        }

        let cancelled = false;

        const loadConfigForVersion = async () => {
            try {
                const result = await bracketApiService.loadVersion(
                    currentVersionId,
                    effectiveTournamentId
                );

                if (!cancelled) {
                    // Chỉ update bracketConfig, không update tree/poolTeams (đã được update trong BracketContext)
                    console.log('t load config o day nè ', result.config);
                    setBracketConfig(result.config);
                    setLastLoadedConfigVersionId(currentVersionId);
                }
            } catch (error) {
                if (!cancelled) {
                    console.error('Failed to load config for version:', error);
                }
            }
        };

        loadConfigForVersion();

        return () => {
            cancelled = true;
        };
    }, [currentVersionId, effectiveTournamentId, lastLoadedConfigVersionId]);

    // Đồng bộ selectedVersion với currentVersionId (source of truth)
    useEffect(() => {
        if (!currentVersionId) {
            setSelectedVersion(null);
            return;
        }

        const matchedVersion = versions.find((v) => v.id === currentVersionId);
        if (matchedVersion) {
            setSelectedVersion((prev) => {
                if (prev?.id === matchedVersion.id) {
                    return prev;
                }
                return matchedVersion;
            });
        }
    }, [currentVersionId, versions]);

    useEffect(() => {
        if (!currentVersionId) return;
        loadVersions({ silent: true });
    }, [currentVersionId, loadVersions]);

    // preview bracket với config - thay đổi tree trực tiếp, không cần snapshot
    const previewBracket = useCallback(
        async (config: BracketConfig, versionId?: number) => {
            setIsLoading(true);
            setError(null);

            try {
                const result = await bracketApiService.previewBracket(
                    effectiveTournamentId ?? undefined,
                    config,
                    versionId
                );

                // Assign temporary IDs cho preview tree (khi id là null)
                const treeWithIds = assignTemporaryIds(result.tree);

                // Thay đổi tree trực tiếp, không cần preview mode
                replaceBracketState({
                    tree: treeWithIds,
                    poolTeams: result.poolTeams,
                });
                markBracketDirty();
            } catch (err: any) {
                setError(err.message || 'Preview failed');
                console.error('Preview error:', err);
            } finally {
                setIsLoading(false);
            }
        },
        [replaceBracketState, markBracketDirty, effectiveTournamentId]
    );

    // save bracket - lưu cả config và tree hiện tại
    const saveBracket = useCallback(
        async (config: BracketConfig) => {
            if (!tree) {
                setError('Không có dữ liệu bracket để lưu');
                return;
            }

            setIsLoading(true);
            setError(null);
            try {
                // Lưu với tree hiện tại (có thể đã được preview)
                const result = await bracketApiService.saveBracket(
                    effectiveTournamentId ?? undefined,
                    config,
                    tree,
                    poolTeams
                );

                // update versions list
                setVersions((prev) => [...prev, result.version]);
                setSelectedVersion(result.version);

                // update main tree từ response (BE đã lưu tree)
                replaceBracketState({
                    tree: result.tree,
                    poolTeams: result.poolTeams,
                });

                // Set currentVersionId từ response (không guard - luôn set để fetch mới)
                if (result.currentVersionId !== undefined) {
                    setCurrentVersionId(result.currentVersionId);
                } else {
                    // Fallback: dùng version.id nếu backend không trả về currentVersionId
                    setCurrentVersionId(result.version.id);
                }

                // Reload versions list để dropdown cập nhật version mới (silent)
                await loadVersions({ silent: true });
                resetBracketDirty();

                console.log('Bracket saved successfully:', result.version);
            } catch (err: any) {
                setError(err.message || 'Save failed');
                console.error('Save error:', err);
            } finally {
                setIsLoading(false);
            }
        },
        [replaceBracketState, tree, poolTeams, effectiveTournamentId, setCurrentVersionId, loadVersions, resetBracketDirty]
    );

    // update version - cập nhật version hiện tại
    const updateVersion = useCallback(
        async (versionId: number, config: BracketConfig) => {
            if (!tree) {
                setError('Không có dữ liệu bracket để lưu');
                return;
            }

            setIsLoading(true);
            setError(null);
            try {
                // Update version với tree và config hiện tại
                const result = await bracketApiService.updateVersion(
                    versionId,
                    effectiveTournamentId ?? undefined,
                    config,
                    tree,
                    poolTeams
                );

                // update versions list
                setVersions((prev) =>
                    prev.map((v) => (v.id === versionId ? result.version : v))
                );

                // update config
                setBracketConfig(config);

                // update main tree từ response (BE đã lưu tree)
                replaceBracketState({
                    tree: result.tree,
                    poolTeams: result.poolTeams,
                });

                // Set currentVersionId từ response (không guard - luôn set để fetch mới)
                if (result.currentVersionId !== undefined) {
                    setCurrentVersionId(result.currentVersionId);
                } else {
                    // Fallback: dùng versionId hiện tại nếu backend không trả về
                    setCurrentVersionId(versionId);
                }

                // Reload versions list để dropdown cập nhật thay đổi (silent)
                await loadVersions({ silent: true });
                resetBracketDirty();

                console.log('Version updated successfully:', result.version);
            } catch (err: any) {
                setError(err.message || 'Update failed');
                console.error('Update error:', err);
            } finally {
                setIsLoading(false);
            }
        },
        [replaceBracketState, tree, poolTeams, effectiveTournamentId, setCurrentVersionId, loadVersions, resetBracketDirty]
    );

    // load version by ID
    const loadAvailableTeams = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const teams = await bracketApiService.loadAvailableTeams(effectiveTournamentId ?? undefined);
            setAvailableTeams(teams);
        } catch (err: any) {
            setError(err.message || 'Failed to load available teams');
            console.error('Load available teams error:', err);
        } finally {
            setIsLoading(false);
        }
    }, [effectiveTournamentId]);

    const loadVersion = useCallback(
        async (versionId: number) => {
            setIsLoading(true);
            setError(null);
            try {
                const result = await bracketApiService.loadVersion(
                    versionId,
                    effectiveTournamentId ?? undefined
                );

                // update main tree
                replaceBracketState({
                    tree: result.tree,
                    poolTeams: result.poolTeams,
                });

                // update config
                console.log('t load lại version o day nè ', result.config);
                setBracketConfig(result.config);
                setLastLoadedConfigVersionId(versionId);

                // find version in list
                const version = versions.find((v) => v.id === versionId);
                if (version) {
                    setSelectedVersion(version);
                }

                // Sync currentVersionId với guard (chỉ set nếu khác)
                setCurrentVersionId((prev) => {
                    if (prev === versionId) return prev;
                    return versionId;
                });
                resetBracketDirty();
            } catch (err: any) {
                setError(err.message || 'Load version failed');
                console.error('Load version error:', err);
            } finally {
                setIsLoading(false);
            }
        },
        [versions, replaceBracketState, setCurrentVersionId, resetBracketDirty, effectiveTournamentId]
    );

    // set current bracket version
    const setCurrentBracketVersion = useCallback(
        async (bracketVersionId: number) => {
            if (!effectiveTournamentId) {
                throw new Error('Missing tournamentId');
            }
            setIsLoading(true);
            setError(null);
            try {
                await bracketApiService.setCurrentBracketVersion(effectiveTournamentId, bracketVersionId);
                // Reload metadata để cập nhật currentVersionId
                await reloadMetadata();
                // Reload versions để cập nhật danh sách (có thể có thay đổi về isOfficial)
                await loadVersions({ silent: true });
            } catch (err: any) {
                setError(err.message || 'Failed to set current bracket version');
                console.error('Set current bracket version error:', err);
                throw err;
            } finally {
                setIsLoading(false);
            }
        },
        [effectiveTournamentId, reloadMetadata, loadVersions]
    );

    // giá trị
    const value = useMemo(
        () => ({
            bracketConfig,
            versions,
            selectedVersion,
            isLoading,
            error,
            updateConfig,
            setVersions,
            selectVersion,
            previewBracket,
            saveBracket,
            updateVersion,
            loadVersions,
            loadVersion,
            availableTeams,
            loadAvailableTeams,
            setCurrentBracketVersion,
        }),
        [
            bracketConfig,
            versions,
            selectedVersion,
            isLoading,
            error,
            updateConfig,
            selectVersion,
            previewBracket,
            saveBracket,
            updateVersion,
            loadVersions,
            loadVersion,
            availableTeams,
            loadAvailableTeams,
            setCurrentBracketVersion,
        ]
    );

    return <ConfigContext.Provider value={value}>{children}</ConfigContext.Provider>;
};

// hook
export const useConfig = () => {
    const context = useContext(ConfigContext);
    if (!context) {
        throw new Error('useConfig must be used within ConfigProvider');
    }
    return context;
};