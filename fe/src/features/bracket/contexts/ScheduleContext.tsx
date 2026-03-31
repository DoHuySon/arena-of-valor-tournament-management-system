import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from 'react';
import { scheduleApiService } from '../services/scheduleApiService';
import { venueApiService } from '../services/venueApiService';
import { useBracket } from './BracketContext';
import {
    Schedule,
    SchedulePhase,
    ScheduleRuleConfig,
    ScheduleVersionDetail,
    ScheduleVersionListItem,
    Venue,
} from '../types/schedule.types';
import { ValidationResult } from '../types';
import { validateScheduleAgainstRule } from '../utils';

type ScheduleContextValue = {
    scheduleVersions: ScheduleVersionListItem[];
    selectedScheduleVersion: ScheduleVersionListItem | null;
    currentScheduleVersionId: number | null;
    schedulePhase: SchedulePhase;
    scheduleRule: ScheduleRuleConfig | null;
    editingRule: ScheduleRuleConfig | null;
    schedules: Map<number, Schedule>;
    scheduleValidation: Map<number, ValidationResult>;
    isScheduleDirty: boolean;
    ensureDraftVersion: () => Promise<ScheduleVersionListItem>;
    selectScheduleVersion: (versionId: number | null) => Promise<void>;
    reloadScheduleVersions: () => Promise<ScheduleVersionListItem[]>;
    saveScheduleDraft: (options?: { name?: string }) => Promise<number | null>;
    publishCurrentSchedule: () => Promise<void>;
    createScheduleVersion: (name?: string) => Promise<void>;
    createBlankScheduleVersion: (name: string) => Promise<void>;
    cloneScheduleVersion: (sourceVersionId: number, name?: string) => Promise<void>;
    previewSchedule: () => Promise<void>;
    updateEditingRule: (updater: (prev: ScheduleRuleConfig) => ScheduleRuleConfig) => void;
    updateScheduleEntry: (
        matchId: number,
        schedule: Partial<Schedule>
    ) => { entry: Schedule; map: Map<number, Schedule> };
    getScheduleById: (matchId: number) => Schedule | undefined;
    setScheduleEntryDirect: (matchId: number, schedule: Schedule) => void;
};

const ScheduleContext = createContext<ScheduleContextValue | undefined>(undefined);

const mapFromSchedules = (entries: Schedule[]): Map<number, Schedule> => {
    const next = new Map<number, Schedule>();
    entries.forEach((schedule) => {
        next.set(schedule.matchId, { ...schedule });
    });
    return next;
};

const mapToSchedulesArray = (entries: Map<number, Schedule>): Schedule[] => {
    return Array.from(entries.values()).map((schedule) => ({ ...schedule }));
};

const normalizeVenueKey = (value?: string | null) => value?.trim().toLowerCase() || '';

const buildOccupancyMap = (entries: Schedule[]): Map<string, number> => {
    const occupancy = new Map<string, number>();
    entries.forEach((entry) => {
        const locationKey = normalizeVenueKey(entry.location);
        if (!locationKey || !entry.date || !entry.time) return;
        const slotKey = `${locationKey}|${entry.date}|${entry.time}`;
        occupancy.set(slotKey, (occupancy.get(slotKey) ?? 0) + 1);
    });
    return occupancy;
};

const createEmptyRule = (): ScheduleRuleConfig => ({
    id: 0,
    name: 'Draft Rule',
    startDate: '',
    endDate: '',
    blackDays: [],
    workStart: '',
    workEnd: '',
    blackHours: [],
    venueIds: [], // Array of venue IDs
    matchDuration: 0,
    maxMatchesPerTeamPerDay: 0,
    weights: {
        preferEarlier: 0,
        preferBalancedVenueUsage: 0,
        preferFairRest: 0,
    },
    minRestBetweenRounds: 0,
});

export const ScheduleProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const {
        schedules,
        setSchedules,
        phase,
        bracketId,
        tournamentId,
        currentVersionId,
        currentScheduleVersionId: bracketCurrentScheduleVersionId,
        isSchedulePublished,
        setIsSchedulePublished,
        setCurrentScheduleVersionId,
        matches,
    } = useBracket();

    const [scheduleVersions, setScheduleVersions] = useState<ScheduleVersionListItem[]>([]);
    const [selectedScheduleVersion, setSelectedScheduleVersion] = useState<ScheduleVersionListItem | null>(null);
    const [schedulePhase, setSchedulePhase] = useState<SchedulePhase>('not-created');
    const [scheduleRule, setScheduleRule] = useState<ScheduleRuleConfig | null>(null);
    const [editingRule, setEditingRule] = useState<ScheduleRuleConfig | null>(null);
    const [scheduleValidation, setScheduleValidation] = useState<Map<number, ValidationResult>>(new Map());
    const [isScheduleDirty, setIsScheduleDirty] = useState(false);
    const [shouldRunClientValidation, setShouldRunClientValidation] = useState(false);
    const [venues, setVenues] = useState<Venue[]>([]);

    // Reset state khi phase không phải EDITING_SCHEDULE
    useEffect(() => {
        if (phase !== 'EDITING_SCHEDULE') {
            setSchedulePhase('not-created');
            setSelectedScheduleVersion(null);
            setScheduleRule(null);
            setEditingRule(null);
            setScheduleVersions([]);
            setIsScheduleDirty(false);
            return;
        }
        setSchedulePhase(isSchedulePublished ? 'published' : 'editing');
    }, [phase, isSchedulePublished]);

    useEffect(() => {
        const loadVenues = async () => {
            try {
                const data = await venueApiService.loadVenues();
                setVenues(data || []);
            } catch (error) {
                console.error('Failed to load venues for validation context:', error);
            }
        };
        loadVenues();
    }, []);

    const venueCapacityByName = useMemo(() => {
        const capacityMap: Record<string, number> = {};
        venues.forEach((venue) => {
            const key = normalizeVenueKey(venue.name);
            if (!key) return;
            capacityMap[key] = venue.maxConcurrentMatches ?? 1;
        });
        return capacityMap;
    }, [venues]);

    const childrenByMatchId = useMemo(() => {
        const map = new Map<number, number[]>();
        (matches || []).forEach((match) => {
            if (!match || typeof match.id !== 'number') return;
            const childIds = (match.childMatchIds || []).filter(
                (childId: number | undefined) => typeof childId === 'number'
            );
            if (childIds.length > 0) {
                map.set(match.id, childIds as number[]);
            }
        });
        return map;
    }, [matches]);

    const replaceSchedules = useCallback(
        (entries: Schedule[], markDirty = false) => {
            setSchedules(mapFromSchedules(entries));
            if (!markDirty) {
                setIsScheduleDirty(false);
                setShouldRunClientValidation(false);
            }
        },
        [setSchedules]
    );

    const reloadScheduleVersions = useCallback(async () => {
        if (!tournamentId || !bracketId) {
            setScheduleVersions([]);
            return [];
        }

        try {
            const versions = await scheduleApiService.loadScheduleVersions(tournamentId, bracketId);
            // API trả về empty array khi phase = EDITING_BRACKET (không error)
            // Hoặc khi phase = EDITING_SCHEDULE nhưng chưa có versions
            setScheduleVersions(versions || []);
            return versions || [];
        } catch (error) {
            // Nếu API trả về error (404, 500), coi như chưa có schedule versions
            // Không hiển thị error vì có thể đang ở phase EDITING_BRACKET
            console.warn('Failed to load schedule versions (may not exist yet):', error);
            setScheduleVersions([]);
            return [];
        }
    }, [tournamentId, bracketId]);

    const serializeSchedules = useCallback(() => {
        return mapToSchedulesArray(schedules);
    }, [schedules]);

    const applyValidationForDataset = useCallback(
        (
            schedulesData: Schedule[],
            ruleData: ScheduleRuleConfig,
            validationMap?: Record<number, ValidationResult>
        ) => {
            if (validationMap) {
                const next = new Map<number, ValidationResult>();
                Object.entries(validationMap).forEach(([matchId, result]) => {
                    next.set(Number(matchId), result);
                });
                setScheduleValidation(next);
                setShouldRunClientValidation(false);
                return;
            }

            const occupancyBySlot = buildOccupancyMap(schedulesData);
            const scheduleLookup = new Map<number, Schedule>();
            schedulesData.forEach((entry) => scheduleLookup.set(entry.matchId, entry));

            const next = new Map<number, ValidationResult>();
            schedulesData.forEach((entry) => {
                const validationResult = validateScheduleAgainstRule(entry, ruleData, {
                    occupancyBySlot,
                    venueCapacityByName,
                    scheduleLookup,
                    childrenByMatchId,
                });
                if (validationResult) {
                    next.set(entry.matchId, validationResult);
                }
            });
            setScheduleValidation(next);
            setShouldRunClientValidation(false);
        },
        [venueCapacityByName, childrenByMatchId]
    );

    const applyVersionPayload = useCallback(
        (detail: ScheduleVersionDetail, versionItem: ScheduleVersionListItem | null) => {
            replaceSchedules(detail.schedules);
            setScheduleRule(detail.rule);
            setEditingRule(detail.rule);

            if (versionItem) {
                setSelectedScheduleVersion(versionItem);
            }

            setIsScheduleDirty(false);
            applyValidationForDataset(detail.schedules, detail.rule, undefined);
        },
        [replaceSchedules, applyValidationForDataset]
    );

    // Load schedule version data khi metadata thay đổi
    useEffect(() => {
        if (phase !== 'EDITING_SCHEDULE' && phase !== 'LOCKED') {
            return;
        }

        let cancelled = false;

        const loadScheduleVersionData = async () => {
            try {
                if (!bracketCurrentScheduleVersionId) {
                    setSchedulePhase('not-created');
                    await reloadScheduleVersions();
                    return;
                }

                const detail = await scheduleApiService.loadScheduleVersion(
                    bracketCurrentScheduleVersionId,
                    tournamentId,
                    bracketId
                );
                if (cancelled) return;
                const versions = await reloadScheduleVersions();
                const versionItem = versions.find((v) => v.id === bracketCurrentScheduleVersionId) || null;
                applyVersionPayload(detail, versionItem);
            } catch (error) {
                if (!cancelled) {
                    console.error('Failed to load schedule version data:', error);
                    setSchedulePhase('not-created');
                }
            }
        };

        loadScheduleVersionData();

        return () => {
            cancelled = true;
        };
    }, [
        phase,
        bracketCurrentScheduleVersionId,
        bracketId,
        tournamentId,
        reloadScheduleVersions,
        applyVersionPayload,
    ]);

    useEffect(() => {
        if (!shouldRunClientValidation) return;
        const activeRule = editingRule ?? scheduleRule;
        if (!activeRule) {
            setScheduleValidation(new Map());
            return;
        }

        const entriesArray = Array.from(schedules.values());
        const occupancyBySlot = buildOccupancyMap(entriesArray);
        const scheduleLookup = new Map<number, Schedule>();
        schedules.forEach((entry, matchId) => {
            scheduleLookup.set(matchId, entry);
        });

        const next = new Map<number, ValidationResult>();
        schedules.forEach((entry, matchId) => {
            const validationResult = validateScheduleAgainstRule(entry, activeRule, {
                occupancyBySlot,
                venueCapacityByName,
                scheduleLookup,
                childrenByMatchId,
            });
            if (validationResult) {
                next.set(matchId, validationResult);
            }
        });
        setScheduleValidation(next);
    }, [
        shouldRunClientValidation,
        schedules,
        scheduleRule,
        editingRule,
        venueCapacityByName,
        childrenByMatchId,
    ]);

    const ensureDraftVersion = useCallback(async (): Promise<ScheduleVersionListItem> => {
        const detail = await scheduleApiService.createScheduleVersion({
            tournamentId: tournamentId ?? null,
            bracketId: bracketId ?? null,
            baseVersionId: currentVersionId ?? null,
            rule: editingRule ?? scheduleRule ?? createEmptyRule(),
            schedules: serializeSchedules(),
        });
        // Reload list để lấy version item mới
        const versions = await reloadScheduleVersions();
        // Tìm version mới nhất (có thể là version đầu tiên trong list hoặc version có id lớn nhất)
        const newVersion = versions.length > 0 ? versions[versions.length - 1] : null;
        if (newVersion) {
            setCurrentScheduleVersionId(newVersion.id);
            applyVersionPayload(detail, newVersion);
            return newVersion;
        }
        throw new Error('Failed to find created version in list');
    }, [
        tournamentId,
        bracketId,
        currentVersionId,
        editingRule,
        scheduleRule,
        serializeSchedules,
        reloadScheduleVersions,
        setCurrentScheduleVersionId,
        applyVersionPayload,
    ]);

    const createScheduleVersionEntry = useCallback(
        async (name?: string) => {
            const detail = await scheduleApiService.createScheduleVersion({
                tournamentId: tournamentId ?? null,
                bracketId: bracketId ?? null,
                name,
                rule: editingRule ?? scheduleRule ?? createEmptyRule(),
                schedules: serializeSchedules(),
            });
            // Reload list để lấy version item mới
            const versions = await reloadScheduleVersions();
            // Tìm version mới nhất hoặc version có name matching
            const newVersion = name
                ? versions.find((v) => v.version === name) || versions[versions.length - 1]
                : versions[versions.length - 1];
            if (newVersion) {
                setCurrentScheduleVersionId(newVersion.id);
                applyVersionPayload(detail, newVersion);
            }
        },
        [
            tournamentId,
            bracketId,
            editingRule,
            scheduleRule,
            serializeSchedules,
            reloadScheduleVersions,
            setCurrentScheduleVersionId,
            applyVersionPayload,
        ]
    );

    const cloneScheduleVersionEntry = useCallback(
        async (sourceVersionId: number, name?: string) => {
            const detail = await scheduleApiService.cloneScheduleVersion({
                tournamentId: tournamentId ?? null,
                bracketId: bracketId ?? null,
                sourceVersionId,
                name,
            });
            // Reload list để lấy version item mới
            const versions = await reloadScheduleVersions();
            // Tìm version mới nhất hoặc version có name matching
            const newVersion = name
                ? versions.find((v) => v.version === name) || versions[versions.length - 1]
                : versions[versions.length - 1];
            if (newVersion) {
                setCurrentScheduleVersionId(newVersion.id);
                applyVersionPayload(detail, newVersion);
            }
        },
        [tournamentId, bracketId, reloadScheduleVersions, setCurrentScheduleVersionId, applyVersionPayload]
    );

    const createBlankScheduleVersionEntry = useCallback(
        async (name: string) => {
            const detail = await scheduleApiService.createScheduleVersion({
                tournamentId: tournamentId ?? null,
                bracketId: bracketId ?? null,
                name,
            });
            const versions = await reloadScheduleVersions();
            const newVersion =
                versions.find((v) => v.version === name) || versions[versions.length - 1];
            if (!newVersion) {
                throw new Error('Failed to find blank schedule version after creation');
            }
            setCurrentScheduleVersionId(newVersion.id);
            applyVersionPayload(detail, newVersion);
        },
        [
            tournamentId,
            bracketId,
            reloadScheduleVersions,
            setCurrentScheduleVersionId,
            applyVersionPayload,
        ]
    );

    const selectScheduleVersion = useCallback(
        async (versionId: number | null) => {
            if (!versionId) {
                setSelectedScheduleVersion(null);
                replaceSchedules([]);
                setSchedulePhase('not-created');
                setIsSchedulePublished(false);
                setIsScheduleDirty(false);
                return;
            }

            try {
                const detail = await scheduleApiService.loadScheduleVersion(
                    versionId,
                    tournamentId,
                    bracketId
                );
                // Reload list và lấy kết quả để tìm version item
                const versions = await reloadScheduleVersions();
                const versionItem = versions.find((v) => v.id === versionId) || null;
                setCurrentScheduleVersionId(versionId);
                applyVersionPayload(detail, versionItem);
            } catch (error) {
                console.error('Failed to select schedule version:', error);
            }
        },
        [tournamentId, bracketId, reloadScheduleVersions, setCurrentScheduleVersionId, applyVersionPayload]
    );

    const updateScheduleEntry = useCallback(
        (matchId: number, schedule: Partial<Schedule>) => {
            let updatedMap: Map<number, Schedule> = new Map();
            let updatedEntry: Schedule = {
                matchId,
                date: null,
                time: null,
                location: null,
            };

            setSchedules((prev) => {
                const next = new Map<number, Schedule>(prev);
                const existing = next.get(matchId) || updatedEntry;
                updatedEntry = {
                    matchId,
                    // Nếu user cung cấp giá trị (kể cả empty string), dùng giá trị đó
                    // Nếu không, giữ nguyên giá trị hiện tại (có thể là null)
                    date: schedule.date !== undefined ? schedule.date : existing.date,
                    time: schedule.time !== undefined ? schedule.time : existing.time,
                    location: schedule.location !== undefined ? schedule.location : existing.location,
                };
                next.set(matchId, updatedEntry);
                updatedMap = next;
                return next;
            });

            setIsScheduleDirty(true);
            setShouldRunClientValidation(true);
            return { entry: updatedEntry, map: updatedMap };
        },
        [setSchedules]
    );

    const previewSchedule = useCallback(async () => {
        const ruleToUse = editingRule ?? scheduleRule ?? createEmptyRule();
        const response = await scheduleApiService.previewSchedule(
            ruleToUse,
            tournamentId,
            bracketId
        );
        const previewedSchedules = response?.schedules ?? [];
        replaceSchedules(previewedSchedules, true);
        // Apply validation using the rule that was sent (not from response, as response doesn't include validation)
        applyValidationForDataset(previewedSchedules, ruleToUse, undefined);
        setIsScheduleDirty(true);
    }, [
        editingRule,
        scheduleRule,
        tournamentId,
        bracketId,
        replaceSchedules,
        applyValidationForDataset,
    ]);

    const saveScheduleDraft = useCallback(
        async (options?: { name?: string }): Promise<number | null> => {
            let targetVersionId = selectedScheduleVersion?.id ?? bracketCurrentScheduleVersionId;
            if (!targetVersionId) {
                const draft = await ensureDraftVersion();
                targetVersionId = draft.id;
            }

            if (!targetVersionId || !editingRule) return null;

            const detail = await scheduleApiService.saveScheduleVersion({
                versionId: targetVersionId,
                name: options?.name ?? selectedScheduleVersion?.version,
                tournamentId: tournamentId ?? null,
                schedules: serializeSchedules(),
                rule: editingRule,
            });

            // Reload list và lấy kết quả để tìm version item
            const versions = await reloadScheduleVersions();
            const versionItem = versions.find((v) => v.id === targetVersionId) || null;
            applyVersionPayload(detail, versionItem);
            setCurrentScheduleVersionId(targetVersionId);
            return targetVersionId;
        },
        [
            selectedScheduleVersion,
            bracketCurrentScheduleVersionId,
            ensureDraftVersion,
            editingRule,
            tournamentId,
            bracketId,
            serializeSchedules,
            applyVersionPayload,
            setCurrentScheduleVersionId,
        ]
    );

    const publishCurrentSchedule = useCallback(async () => {
        const versionId = await saveScheduleDraft();
        if (!versionId) return;
        const detail = await scheduleApiService.publishScheduleVersion(
            versionId,
            tournamentId
        );
        // Reload list và lấy kết quả để tìm version item
        const versions = await reloadScheduleVersions();
        const versionItem = versions.find((v) => v.id === versionId) || null;
        applyVersionPayload(detail, versionItem);
        setIsSchedulePublished(true);
    }, [
        saveScheduleDraft,
        reloadScheduleVersions,
        applyVersionPayload,
        setIsSchedulePublished,
        tournamentId,
        bracketId,
    ]);

    const getScheduleById = useCallback(
        (matchId: number) => {
            return schedules.get(matchId);
        },
        [schedules]
    );

    const setScheduleEntryDirect = useCallback(
        (matchId: number, schedule: Schedule) => {
            setSchedules((prev) => {
                const next = new Map(prev);
                next.set(matchId, { ...schedule, matchId });
                return next;
            });
        },
        []
    );

    const updateEditingRule = useCallback(
        (updater: (prev: ScheduleRuleConfig) => ScheduleRuleConfig) => {
            setEditingRule((prev) => {
                const base = prev ?? scheduleRule ?? createEmptyRule();
                const updated = updater(base);
                setIsScheduleDirty(true);
                setShouldRunClientValidation(true);
                return updated;
            });
        },
        [scheduleRule]
    );

    useEffect(() => {
        if (scheduleRule && !editingRule) {
            setEditingRule({ ...scheduleRule });
        }
    }, [scheduleRule, editingRule]);

    const value = useMemo(
        () => ({
            scheduleVersions,
            selectedScheduleVersion,
            currentScheduleVersionId: bracketCurrentScheduleVersionId,
            schedulePhase,
            scheduleRule,
            editingRule,
            schedules,
            scheduleValidation,
            isScheduleDirty,
            ensureDraftVersion,
            selectScheduleVersion,
            reloadScheduleVersions,
            saveScheduleDraft,
            publishCurrentSchedule,
            createScheduleVersion: createScheduleVersionEntry,
            createBlankScheduleVersion: createBlankScheduleVersionEntry,
            cloneScheduleVersion: cloneScheduleVersionEntry,
            previewSchedule,
            updateEditingRule,
            updateScheduleEntry,
            getScheduleById,
            setScheduleEntryDirect,
        }),
        [
            scheduleVersions,
            selectedScheduleVersion,
            bracketCurrentScheduleVersionId,
            schedulePhase,
            scheduleRule,
            editingRule,
            schedules,
            scheduleValidation,
            isScheduleDirty,
            ensureDraftVersion,
            selectScheduleVersion,
            reloadScheduleVersions,
            saveScheduleDraft,
            publishCurrentSchedule,
            createScheduleVersionEntry,
            createBlankScheduleVersionEntry,
            cloneScheduleVersionEntry,
            previewSchedule,
            updateEditingRule,
            updateScheduleEntry,
            getScheduleById,
            setScheduleEntryDirect,
        ]
    );

    return <ScheduleContext.Provider value={value}>{children}</ScheduleContext.Provider>;
};

export const useSchedule = () => {
    const context = useContext(ScheduleContext);
    if (!context) {
        throw new Error('useSchedule must be used within ScheduleProvider');
    }
    return context;
};


