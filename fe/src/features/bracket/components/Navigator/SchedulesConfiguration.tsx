import React, { useEffect, useMemo, useState } from 'react';
import {
    FiPlus,
    FiSettings,
    FiCalendar,
    FiClock,
    FiMapPin,
    FiSliders,
    FiEdit2,
    FiTrash2,
    FiChevronDown,
    FiAlertCircle,
} from 'react-icons/fi';
import { MdMoreVert } from 'react-icons/md';

import { AccordionItem } from '../../../../components/ui/AccordionItem';
import { useSchedule, useBracket } from '../../contexts';
import { ScheduleRuleConfig, ScheduleRuleBlackHour, Venue } from '../../types/schedule.types';
import { scheduleApiService } from '../../services/scheduleApiService';
import PortalModal from '../../../../components/ui/modal/PortalModal';
import { BsX } from 'react-icons/bs';
import { venueApiService } from '../../services/venueApiService';
import DateTimePicker from '../../../../components/form/date-time-picker';
import TimePicker from '../../../../components/form/time-picker';
import BlackDaysPicker from '../../../../components/form/black-days-picker';

type SectionKey =
    | 'general'
    | 'blackDays'
    | 'blackHours'
    | 'venues'
    | 'weights';

type WeightKey = keyof ScheduleRuleConfig['weights'];

const formatTimeRange = (start?: string | null, end?: string | null) => {
    if (!start && !end) return '—';
    return `${start ?? '??'} - ${end ?? '??'}`;
};

export const SchedulesConfiguration: React.FC = () => {
    const {
        scheduleVersions,
        selectedScheduleVersion,
        schedulePhase,
        scheduleRule,
        editingRule,
        updateEditingRule,
        isScheduleDirty,
        ensureDraftVersion,
        selectScheduleVersion,
        reloadScheduleVersions,
        saveScheduleDraft,
        previewSchedule,
        createScheduleVersion,
    } = useSchedule();
    const { phase, tournamentId, reloadMetadata } = useBracket();

    const [isBusy, setIsBusy] = useState(false);
    const [sections, setSections] = useState<Record<SectionKey, boolean>>({
        general: true,
        blackDays: false,
        blackHours: false,
        venues: false,
        weights: false,
    });
    const [versionName, setVersionName] = useState(selectedScheduleVersion?.version ?? '');
    const [isNameDirty, setIsNameDirty] = useState(false);
    const [versionNameError, setVersionNameError] = useState<string | null>(null);
    const [openDropdown, setOpenDropdown] = useState(false);


    const handleCreateDraft = async () => {
        setIsBusy(true);
        try {
            await ensureDraftVersion();
        } finally {
            setIsBusy(false);
        }
    };

    const handleSelectVersion = async (event: React.ChangeEvent<HTMLSelectElement>) => {
        const value = event.target.value;
        setIsBusy(true);
        try {
            await selectScheduleVersion(value ? Number(value) : null);
        } finally {
            setIsBusy(false);
        }
    };

    const handleSaveVersion = async () => {
        setIsBusy(true);
        try {
            await saveScheduleDraft({ name: versionName || undefined });
            setIsNameDirty(false);
        } finally {
            setIsBusy(false);
        }
    };

    const handlePreviewSchedule = async () => {
        setIsBusy(true);
        try {
            await previewSchedule();
        } finally {
            setIsBusy(false);
        }
    };

    const requireVersionName = () => {
        const trimmed = versionName.trim();
        if (!trimmed) {
            setVersionNameError('Vui lòng nhập tên lịch.');
            return null;
        }
        return trimmed;
    };

    const handleSaveAsNewVersion = async () => {
        const trimmedName = requireVersionName();
        if (!trimmedName) return;

        // Validate tên không được trùng với các version hiện có (trừ version hiện tại)
        const nameExists = scheduleVersions.some(
            (v) => v.version === trimmedName && v.id !== selectedScheduleVersion?.id
        );
        if (nameExists) {
            setVersionNameError('Tên phiên bản đã tồn tại. Vui lòng chọn tên khác.');
            return;
        }

        setIsBusy(true);
        try {
            // Đồng bộ name trong rule với tên hiển thị version
            if (updateEditingRule) {
                updateEditingRule((prev) => ({
                    ...prev,
                    name: trimmedName,
                }));
            }

            // Sao chép với rule và schedule hiện tại (đã có name trùng với version)
            await createScheduleVersion(trimmedName);
            setIsNameDirty(false);
            setVersionNameError(null);
        } catch (error: any) {
            const apiMessage =
                error?.response?.data?.message || 'Không thể tạo phiên bản mới. Vui lòng thử lại.';
            setVersionNameError(apiMessage);
            console.error('Failed to save as new version:', error);
        } finally {
            setIsBusy(false);
        }
    };

    const handleSaveAsOfficialVersion = async () => {
        const trimmedName = requireVersionName();
        if (!trimmedName) return;

        // Validate tên không được trống
        if (!trimmedName) {
            setVersionNameError('Vui lòng nhập tên hiển thị');
            return;
        }

        // Validate tên không được trùng với các version hiện có (trừ version hiện tại)
        const nameExists = scheduleVersions.some(
            (v) => v.version === trimmedName && v.id !== selectedScheduleVersion?.id
        );
        if (nameExists) {
            setVersionNameError('Tên phiên bản đã tồn tại. Vui lòng chọn tên khác.');
            return;
        }

        setIsBusy(true);
        try {
            let savedVersionId: number;

            // Nếu đã có version (đang edit), lưu version hiện tại
            if (selectedScheduleVersion?.id) {
                savedVersionId = await saveScheduleDraft({ name: trimmedName }) ?? selectedScheduleVersion.id;
            } else {
                // Nếu chưa có version, tạo mới với rule và schedule hiện tại
                await createScheduleVersion(trimmedName);
                // Reload versions để lấy version mới nhất
                const versions = await reloadScheduleVersions();
                const newVersion = versions.find((v) => v.version === trimmedName) || versions[versions.length - 1];
                if (!newVersion) {
                    throw new Error('Failed to find new schedule version after creation');
                }
                savedVersionId = newVersion.id;
            }

            // Set làm current version (chính thức)
            if (tournamentId && savedVersionId) {
                await scheduleApiService.setCurrentScheduleVersion(tournamentId, savedVersionId);
                // Reload metadata để sync với backend
                await reloadMetadata();
            }

            // Reload versions để cập nhật danh sách (có thể có thay đổi về official)
            await reloadScheduleVersions();

            setIsNameDirty(false);
            setVersionNameError(null);
        } catch (error: any) {
            const apiMessage =
                error?.response?.data?.message || 'Không thể lưu làm phiên bản chính thức. Vui lòng thử lại.';
            setVersionNameError(apiMessage);
            console.error('Failed to save as official version:', error);
        } finally {
            setIsBusy(false);
        }
    };

    const currentRule = editingRule ?? scheduleRule;

    const ensureRule = (): ScheduleRuleConfig => {
        if (currentRule) return currentRule;
        return {
            id: 0,
            name: 'Default',
            startDate: '',
            endDate: '',
            blackDays: [],
            workStart: '',
            workEnd: '',
            blackHours: [],
            venueIds: [],
            matchDuration: 0,
            maxMatchesPerTeamPerDay: 0,
            weights: {
                preferEarlier: 0,
                preferBalancedVenueUsage: 0,
                preferFairRest: 0,
            },
            minRestBetweenRounds: 0,
        };
    };

    const rule = ensureRule();

    const toggleSection = (key: SectionKey) => {
        setSections((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    const handleRuleChange = (changes: Partial<ScheduleRuleConfig>) => {
        if (!updateEditingRule) return;
        updateEditingRule((prev) => ({
            ...prev,
            ...changes,
        }));
    };


    // Black Hours handlers
    const handleAddBlackHour = () => {
        setIsAddingBlackHour(true);
        setNewBlackHour({ start: '12:00', end: '13:00' });
    };

    const handleEditBlackHour = (index: number) => {
        setEditingBlackHourIndex(index);
        setIsAddingBlackHour(false);
    };

    const handleSaveBlackHour = () => {
        if (editingBlackHourIndex !== null) {
            // Edit existing
            const updated = [...rule.blackHours];
            updated[editingBlackHourIndex] = {
                ...updated[editingBlackHourIndex],
                start: newBlackHour.start,
                end: newBlackHour.end,
            };
            handleRuleChange({ blackHours: updated });
            setEditingBlackHourIndex(null);
        } else if (isAddingBlackHour) {
            // Add new
            const newHour: ScheduleRuleBlackHour = {
                id: Date.now(),
                start: newBlackHour.start,
                end: newBlackHour.end,
            };
            handleRuleChange({ blackHours: [...rule.blackHours, newHour] });
            setIsAddingBlackHour(false);
            setNewBlackHour({ start: '12:00', end: '13:00' });
        }
    };

    const handleCancelBlackHour = () => {
        setIsAddingBlackHour(false);
        setEditingBlackHourIndex(null);
        setNewBlackHour({ start: '12:00', end: '13:00' });
    };

    const handleRemoveBlackHour = (id: number) => {
        handleRuleChange({
            blackHours: rule.blackHours.filter(bh => bh.id !== id)
        });
    };

    // Venues handlers
    const handleAddVenue = () => {
        setEditingVenueId(null);
        setVenueForm({ name: '', maxConcurrentMatches: 1 });
        setIsVenueModalOpen(true);
    };

    const handleEditVenue = (venueId: number) => {
        const venue = allVenues.find(v => v.id === venueId);
        if (venue) {
            setEditingVenueId(venueId);
            setVenueForm({ name: venue.name, maxConcurrentMatches: venue.maxConcurrentMatches });
            setIsVenueModalOpen(true);
        }
    };

    const handleSaveVenue = async () => {
        if (!venueForm.name.trim() || venueForm.maxConcurrentMatches <= 0) {
            return; // Basic validation
        }

        try {
            setIsBusy(true);
            if (editingVenueId) {
                // Edit existing venue via API
                const updatedVenue = await venueApiService.updateVenue(editingVenueId, venueForm);
                // Update allVenues cache
                setAllVenues(prev => prev.map(v => v.id === editingVenueId ? updatedVenue : v));
            } else {
                // Create new venue via API
                const newVenue = await venueApiService.createVenue(venueForm);
                // Add to allVenues cache
                setAllVenues(prev => [...prev, newVenue]);
                // Add venue ID to rule.venueIds
                handleRuleChange({ venueIds: [...(rule.venueIds || []), newVenue.id] });
            }
            handleCloseVenueModal();
        } catch (error) {
            console.error('Failed to save venue:', error);
            // TODO: Show error toast
        } finally {
            setIsBusy(false);
        }
    };

    const handleRemoveVenueFromRule = (venueId: number) => {
        handleRuleChange({
            venueIds: (rule.venueIds || []).filter(id => id !== venueId)
        });
    };

    const handleAddVenueToRule = (venueId: number) => {
        const currentVenueIds = rule.venueIds || [];
        if (!currentVenueIds.includes(venueId)) {
            handleRuleChange({ venueIds: [...currentVenueIds, venueId] });
        }
    };

    const handleCloseVenueModal = () => {
        setIsVenueModalOpen(false);
        setEditingVenueId(null);
        setVenueForm({ name: '', maxConcurrentMatches: 1 });
    };


    const handleWeightChange = (key: WeightKey, value: number) => {
        updateEditingRule((prev) => ({
            ...prev,
            weights: {
                ...prev.weights,
                [key]: value,
            },
        }));
    };

    // Black Hours state
    const [editingBlackHourIndex, setEditingBlackHourIndex] = useState<number | null>(null);
    const [isAddingBlackHour, setIsAddingBlackHour] = useState(false);
    const [newBlackHour, setNewBlackHour] = useState<{ start: string; end: string }>({ start: '12:00', end: '13:00' });

    // Venues state
    const [isVenueModalOpen, setIsVenueModalOpen] = useState(false);
    const [editingVenueId, setEditingVenueId] = useState<number | null>(null);
    const [venueForm, setVenueForm] = useState<{ name: string; maxConcurrentMatches: number }>({ name: '', maxConcurrentMatches: 1 });
    const [allVenues, setAllVenues] = useState<Venue[]>([]);
    const [isLoadingVenues, setIsLoadingVenues] = useState(false);

    // Load venues from API
    useEffect(() => {
        const loadVenues = async () => {
            setIsLoadingVenues(true);
            try {
                const venues = await venueApiService.loadVenues();
                setAllVenues(venues);
            } catch (error) {
                console.error('Failed to load venues:', error);
            } finally {
                setIsLoadingVenues(false);
            }
        };
        loadVenues();
    }, []);

    // Get venues that are selected in rule (based on IDs)
    const selectedVenues = useMemo(() => {
        if (!rule.venueIds || !Array.isArray(rule.venueIds)) return [];
        return allVenues.filter(venue => rule.venueIds.includes(venue.id));
    }, [allVenues, rule.venueIds]);


    useEffect(() => {
        setVersionName(selectedScheduleVersion?.version ?? '');
        setIsNameDirty(false);
        setVersionNameError(null);
    }, [selectedScheduleVersion?.id]);

    const weightItems = useMemo(() => {
        if (!rule?.weights) return [];
        return (Object.keys(rule.weights) as WeightKey[]).map((key) => ({
            key,
            label:
                {
                    preferEarlier: 'Ưu tiên xếp trận sớm',
                    preferBalancedVenueUsage: 'Cân bằng địa điểm thi đấu',
                    preferFairRest: 'Ưu tiên khoảng nghỉ công bằng',
                }[key] ?? key,
            value: rule.weights[key] ?? 0,
        }));
    }, [rule]);

    const canSave = isScheduleDirty || isNameDirty;

    // Không cho phép chọn ngày bắt đầu trong quá khứ
    const todayStr = useMemo(() => {
        const today = new Date();
        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const day = String(today.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }, []);

    if (schedulePhase === 'not-created') {
        return (
            <div className="h-full flex flex-col items-center justify-center p-6 bg-brand-surface-soft text-center">
                <div className="w-16 h-16 bg-brand-accent-soft rounded-full flex items-center justify-center mb-4 border border-brand-accent/30">
                    <FiPlus className="text-brand-accent" size={28} />
                </div>
                <h3 className="text-lg font-bold text-brand-text-main mb-2">Chưa có lịch thi đấu</h3>
                <p className="text-sm text-brand-text-muted max-w-xs mb-6">
                    Sau khi khóa nhánh đấu, hãy tạo bản nháp lịch để bắt đầu phân bổ trận đấu.
                </p>
                <button
                    onClick={handleCreateDraft}
                    disabled={isBusy}
                    className="flex items-center gap-2 px-5 py-2.5 bg-brand-accent text-brand-text-main text-sm font-semibold rounded-theme hover:bg-brand-accent-hover transition shadow-sm disabled:opacity-50"
                >
                    <FiPlus size={16} /> Tạo bản nháp lịch
                </button>
            </div>
        );
    }

    const isLockedPhase = phase === 'LOCKED';
    if (isLockedPhase) {
        return (
            <div className="h-full flex items-center justify-center bg-brand-surface-soft text-brand-text-muted text-sm">
                Lịch thi đấu đã được khóa. Không thể chỉnh sửa.
            </div>
        );
    }

    return (
        <div className="flex flex-col h-full bg-brand-surface-soft border-l border-theme shadow-2xl">
            <div className="px-5 py-4 border-b-2 border-theme bg-brand-surface shadow-md flex-shrink-0">
                <div className="flex items-center justify-between mb-3">
                    <div>
                        <p className="text-xs font-bold text-brand-text-muted uppercase tracking-wider">
                            Phiên bản lịch
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2 mb-3">
                    <div className="relative w-full">
                        <select
                            value={selectedScheduleVersion?.id ?? ''}
                            onChange={handleSelectVersion}
                            disabled={isBusy || scheduleVersions.length === 0}
                            className="w-full appearance-none cursor-pointer bg-brand-surface-soft text-brand-text-main font-semibold text-sm pl-3 pr-9 py-2 rounded-theme border-2 border-theme hover:border-brand-accent hover:bg-brand-surface focus:outline-none focus:ring-2 focus:ring-brand-accent-soft focus:border-brand-accent focus:bg-brand-surface transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                        >
                            {scheduleVersions.map((version) => (
                                <option key={version.id} value={version.id}>
                                    {version.version} {version.official ? '(Hiện hành)' : ''}
                                </option>
                            ))}
                        </select>
                        <div className="absolute inset-y-0 right-0 flex items-center px-2.5 pointer-events-none text-brand-text-muted">
                            <FiChevronDown size={16} />
                        </div>
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-bold text-brand-text-muted uppercase mb-1.5 tracking-wider">
                        Tên hiển thị
                    </label>
                    <input
                        type="text"
                        value={versionName}
                        onChange={(e) => {
                            setVersionName(e.target.value);
                            setIsNameDirty(true);
                            setVersionNameError(null);
                        }}
                        placeholder="Ví dụ: Lịch đấu Chính Thức"
                        className={`w-full px-3 py-2 bg-brand-surface border-2 rounded-theme text-sm font-medium text-brand-text-main focus:outline-none focus:ring-2 focus:ring-brand-accent-soft transition-all shadow-sm ${versionNameError ? 'border-error-500 focus:ring-error-500/30 focus:border-error-500' : 'border-theme focus:border-brand-accent'}`}
                    />
                    {versionNameError && (
                        <p className="mt-1.5 text-xs text-error-300 flex items-center gap-1.5 font-medium">
                            <FiAlertCircle size={13} /> {versionNameError}
                        </p>
                    )}
                </div>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar bg-brand-bg-main p-3 space-y-3">
                <div className="bg-brand-surface rounded-xl border-2 border-theme shadow-lg overflow-hidden">
                    <AccordionItem
                        title="Cấu hình chung"
                        icon={FiSettings}
                        isOpen={sections.general}
                        onToggle={() => toggleSection('general')}
                        subTitle="Ngày, giờ & thời lượng"
                    >
                        <div className="px-3 pb-3 space-y-3">
                            <div className="grid grid-cols-2 gap-3">
                                <DateTimePicker
                                    id="schedule-start-date"
                                    label="Ngày bắt đầu"
                                    value={rule.startDate || ''}
                                    onChange={(dateStr) => handleRuleChange({ startDate: dateStr })}
                                    placeholder="Chọn ngày bắt đầu"
                                    minDate={todayStr}
                                />
                                <DateTimePicker
                                    id="schedule-end-date"
                                    label="Ngày kết thúc"
                                    value={rule.endDate || ''}
                                    onChange={(dateStr) => handleRuleChange({ endDate: dateStr })}
                                    placeholder="Chọn ngày kết thúc"
                                    minDate={rule.startDate || undefined}
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <TimePicker
                                    id="schedule-work-start"
                                    label="Giờ bắt đầu"
                                    value={rule.workStart || ''}
                                    onChange={(time) => handleRuleChange({ workStart: time })}
                                    placeholder="Chọn giờ bắt đầu"
                                />
                                <TimePicker
                                    id="schedule-work-end"
                                    label="Giờ kết thúc"
                                    value={rule.workEnd || ''}
                                    onChange={(time) => handleRuleChange({ workEnd: time })}
                                    placeholder="Chọn giờ kết thúc"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-[11px] font-bold text-brand-text-muted mb-1 uppercase">Thời lượng trận đấu</label>
                                    <div className="flex items-center gap-2 bg-brand-surface border border-theme rounded-theme px-2 focus-within:ring-1 focus-within:ring-brand-accent focus-within:border-brand-accent">
                                        <input
                                            type="number"
                                            value={rule.matchDuration || 0}
                                            onChange={(e) => handleRuleChange({ matchDuration: parseInt(e.target.value, 10) || 0 })}
                                            className="w-full py-2 text-xs outline-none font-medium text-brand-text-main bg-transparent"
                                        />
                                        <span className="text-[10px] text-brand-text-muted font-bold uppercase whitespace-nowrap">Phút / trận</span>
                                    </div></div>
                                <div>
                                    <label className="block text-[11px] font-bold text-brand-text-muted mb-1 uppercase">Tối đa trận / ngày / đội</label>
                                    <div className="flex items-center gap-2 bg-brand-surface border border-theme rounded-theme px-2 focus-within:ring-1 focus-within:ring-brand-accent focus-within:border-brand-accent">
                                        <input
                                            type="number"
                                            value={rule.maxMatchesPerTeamPerDay || 0}
                                            onChange={(e) => handleRuleChange({ maxMatchesPerTeamPerDay: parseInt(e.target.value, 10) || 0 })}
                                            className="w-full py-2 text-xs outline-none font-medium text-brand-text-main bg-transparent"
                                        />
                                        <span className="text-[10px] text-brand-text-muted font-bold uppercase whitespace-nowrap">Trận</span>
                                    </div></div>
                            </div>
                            <div>
                                <label className="block text-[11px] font-bold text-brand-text-muted mb-1 uppercase">Nghỉ giữa các vòng</label>
                                <div className="flex items-center gap-2 bg-brand-surface border border-theme rounded-theme px-2 focus-within:ring-1 focus-within:ring-brand-accent focus-within:border-brand-accent">
                                    <input
                                        type="number"
                                        value={rule.minRestBetweenRounds || 0}
                                        onChange={(e) => handleRuleChange({ minRestBetweenRounds: parseInt(e.target.value, 10) || 0 })}
                                        className="w-full py-2 text-xs outline-none font-medium text-brand-text-main bg-transparent"
                                    />
                                    <span className="text-[10px] text-brand-text-muted font-bold uppercase whitespace-nowrap">Phút</span>
                                </div>
                            </div>
                        </div>
                    </AccordionItem>
                </div>

                <div className="bg-brand-surface rounded-xl border-2 border-theme shadow-lg overflow-hidden">
                    <AccordionItem
                        title="Ngày nghỉ (Black Days)"
                        icon={FiCalendar}
                        isOpen={sections.blackDays}
                        onToggle={() => toggleSection('blackDays')}
                    >
                        <div className="px-3 pb-3">
                            <BlackDaysPicker
                                id="black-days-picker"
                                selectedDates={rule.blackDays || []}
                                onChange={(dates) => handleRuleChange({ blackDays: dates })}
                                startDate={rule.startDate || undefined}
                                endDate={rule.endDate || undefined}
                            />
                        </div>
                    </AccordionItem>
                </div>

                <div className="bg-brand-surface rounded-xl border-2 border-theme shadow-lg overflow-hidden">
                    <AccordionItem
                        title="Giờ nghỉ (Black Hours)"
                        icon={FiClock}
                        isOpen={sections.blackHours}
                        onToggle={() => toggleSection('blackHours')}
                    >
                        <div className="px-3 pb-3 space-y-2">
                            {rule.blackHours.map((slot, index) => (
                                editingBlackHourIndex === index ? (
                                    <div
                                        key={slot.id ?? `${slot.start}-${slot.end}`}
                                        className="p-3 bg-brand-accent-soft border-2 border-brand-accent/40 rounded-theme"
                                    >
                                        <div className="space-y-2">
                                            <div className="grid grid-cols-2 gap-2">
                                                <div>
                                                    <label className="block text-[11px] font-bold text-brand-text-muted mb-1 uppercase">Giờ bắt đầu</label>
                                                    <input
                                                        type="time"
                                                        value={newBlackHour.start}
                                                        onChange={(e) => setNewBlackHour({ ...newBlackHour, start: e.target.value })}
                                                        className="w-full p-2 border border-theme rounded-theme text-xs focus:ring-1 focus:ring-brand-accent outline-none bg-brand-surface text-brand-text-main"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-[11px] font-bold text-brand-text-muted mb-1 uppercase">Giờ kết thúc</label>
                                                    <input
                                                        type="time"
                                                        value={newBlackHour.end}
                                                        onChange={(e) => setNewBlackHour({ ...newBlackHour, end: e.target.value })}
                                                        className="w-full p-2 border border-theme rounded-theme text-xs focus:ring-1 focus:ring-brand-accent outline-none bg-brand-surface text-brand-text-main"
                                                    />
                                                </div>
                                            </div>
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={handleSaveBlackHour}
                                                    className="flex-1 px-3 py-1.5 bg-brand-accent text-brand-text-main text-xs font-semibold rounded-theme hover:bg-brand-accent-hover transition"
                                                >
                                                    Lưu
                                                </button>
                                                <button
                                                    onClick={handleCancelBlackHour}
                                                    className="flex-1 px-3 py-1.5 bg-brand-surface-soft text-brand-text-main text-xs font-semibold rounded-theme hover:bg-brand-surface transition"
                                                >
                                                    Hủy
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div
                                        key={slot.id ?? `${slot.start}-${slot.end}`}
                                        className="flex items-center justify-between bg-brand-surface px-3 py-2 border border-theme rounded-theme shadow-sm group"
                                    >
                                        <div className="flex flex-col">
                                            <span className="text-xs font-bold text-brand-text-main">{formatTimeRange(slot.start, slot.end)}</span>
                                            <span className="text-[10px] text-brand-text-muted">Khoảng nghỉ #{slot.id ?? '?'}</span>
                                        </div>
                                        <div className="flex items-center gap-1">
                                            <button
                                                className="text-brand-text-muted hover:text-brand-accent transition p-1 opacity-0 group-hover:opacity-100"
                                                onClick={() => handleEditBlackHour(index)}
                                                title="Sửa giờ nghỉ"
                                            >
                                                <FiEdit2 size={14} />
                                            </button>
                                            <button
                                                className="text-brand-text-muted hover:text-error-400 transition p-1 opacity-0 group-hover:opacity-100"
                                                onClick={() => handleRemoveBlackHour(slot.id ?? 0)}
                                                title="Xóa giờ nghỉ"
                                            >
                                                <FiTrash2 size={14} />
                                            </button>
                                        </div>
                                    </div>
                                )
                            ))}
                            {isAddingBlackHour && (
                                <div className="p-3 bg-brand-accent-soft border-2 border-brand-accent/40 rounded-theme">
                                    <div className="space-y-2">
                                        <div className="grid grid-cols-2 gap-2">
                                            <div>
                                                <label className="block text-[11px] font-bold text-brand-text-muted mb-1 uppercase">Giờ bắt đầu</label>
                                                <input
                                                    type="time"
                                                    value={newBlackHour.start}
                                                    onChange={(e) => setNewBlackHour({ ...newBlackHour, start: e.target.value })}
                                                    className="w-full p-2 border border-theme rounded-theme text-xs focus:ring-1 focus:ring-brand-accent outline-none bg-brand-surface text-brand-text-main"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-[11px] font-bold text-brand-text-muted mb-1 uppercase">Giờ kết thúc</label>
                                                <input
                                                    type="time"
                                                    value={newBlackHour.end}
                                                    onChange={(e) => setNewBlackHour({ ...newBlackHour, end: e.target.value })}
                                                    className="w-full p-2 border border-theme rounded-theme text-xs focus:ring-1 focus:ring-brand-accent outline-none bg-brand-surface text-brand-text-main"
                                                />
                                            </div>
                                        </div>
                                        <div className="flex gap-2">
                                            <button
                                                onClick={handleSaveBlackHour}
                                                className="flex-1 px-3 py-1.5 bg-brand-accent text-brand-text-main text-xs font-semibold rounded-theme hover:bg-brand-accent-hover transition"
                                            >
                                                Lưu
                                            </button>
                                            <button
                                                onClick={handleCancelBlackHour}
                                                className="flex-1 px-3 py-1.5 bg-brand-surface-soft text-brand-text-main text-xs font-semibold rounded-theme hover:bg-brand-surface transition"
                                            >
                                                Hủy
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            )}
                            {!isAddingBlackHour && (
                                <button
                                    onClick={handleAddBlackHour}
                                    className="w-full py-2 border border-dashed border-brand-accent text-brand-accent text-xs font-semibold rounded-theme hover:bg-brand-accent-soft flex items-center justify-center gap-1 transition"
                                >
                                    <FiPlus size={14} /> Thêm giờ nghỉ
                                </button>
                            )}
                        </div>
                    </AccordionItem>
                </div>

                <div className="bg-brand-surface rounded-xl border-2 border-theme shadow-lg overflow-hidden">
                    <AccordionItem
                        title="Sân vận động (Venues)"
                        icon={FiMapPin}
                        isOpen={sections.venues}
                        onToggle={() => toggleSection('venues')}
                        subTitle={`${rule.venueIds?.length || 0} sân được chọn`}
                    >
                        <div className="px-3 pb-3">
                            {isLoadingVenues ? (
                                <div className="text-center py-4 text-sm text-brand-text-muted">Đang tải danh sách sân...</div>
                            ) : (
                                <div className="space-y-2">
                                    {/* Selected venues */}
                                    {selectedVenues.length > 0 && (
                                        <div className="space-y-2">
                                            <div className="text-[10px] font-bold text-brand-text-muted uppercase">Sân đã chọn</div>
                                            {selectedVenues.map((venue) => (
                                                <div
                                                    key={venue.id}
                                                    className="flex items-center gap-3 p-2 bg-brand-accent-soft border border-brand-accent/40 rounded-theme hover:border-brand-accent transition group shadow-sm"
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={true}
                                                        onChange={() => handleRemoveVenueFromRule(venue.id)}
                                                        className="w-4 h-4 text-brand-accent border-theme rounded focus:ring-brand-accent"
                                                    />
                                                    <div className="flex-1">
                                                        <div className="text-sm font-medium text-brand-text-main">{venue.name}</div>
                                                        <div className="text-[10px] text-brand-text-muted">
                                                            Tối đa {venue.maxConcurrentMatches} trận đồng thời
                                                        </div>
                                                    </div>
                                                    <button
                                                        onClick={() => handleEditVenue(venue.id)}
                                                        className="text-brand-text-muted hover:text-brand-accent p-1.5 rounded-theme hover:bg-brand-surface transition opacity-0 group-hover:opacity-100"
                                                        title="Sửa sân"
                                                    >
                                                        <FiEdit2 size={14} />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {/* Available venues (not selected) */}
                                    {allVenues.filter(v => !(rule.venueIds || []).includes(v.id)).length > 0 && (
                                        <div className="space-y-2 pt-2 border-t border-theme">
                                            <div className="text-[10px] font-bold text-brand-text-muted uppercase">Sân có sẵn</div>
                                            {allVenues.filter(v => !(rule.venueIds || []).includes(v.id)).map((venue) => (
                                                <div
                                                    key={venue.id}
                                                    className="flex items-center gap-3 p-2 bg-brand-surface border border-theme rounded-theme hover:border-brand-accent transition group shadow-sm"
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={false}
                                                        onChange={() => handleAddVenueToRule(venue.id)}
                                                        className="w-4 h-4 text-brand-accent border-theme rounded focus:ring-brand-accent"
                                                    />
                                                    <div className="flex-1">
                                                        <div className="text-sm font-medium text-brand-text-main">{venue.name}</div>
                                                        <div className="text-[10px] text-brand-text-muted">
                                                            Tối đa {venue.maxConcurrentMatches} trận đồng thời
                                                        </div>
                                                    </div>
                                                    <button
                                                        onClick={() => handleEditVenue(venue.id)}
                                                        className="text-brand-text-muted hover:text-brand-accent p-1.5 rounded-theme hover:bg-brand-surface-soft transition opacity-0 group-hover:opacity-100"
                                                        title="Sửa sân"
                                                    >
                                                        <FiEdit2 size={14} />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {allVenues.length === 0 && (
                                        <div className="text-center py-4 text-sm text-brand-text-muted">Chưa có sân nào. Hãy tạo sân mới.</div>
                                    )}

                                    <button
                                        onClick={handleAddVenue}
                                        className="w-full py-2 bg-brand-surface border border-brand-accent text-brand-accent text-xs font-bold rounded-theme hover:bg-brand-accent-soft flex items-center justify-center gap-2 shadow-sm transition"
                                    >
                                        <FiPlus size={14} /> Thêm sân mới
                                    </button>
                                </div>
                            )}
                        </div>
                    </AccordionItem>
                </div>

                <div className="bg-brand-surface rounded-xl border-2 border-theme shadow-lg overflow-hidden">
                    <AccordionItem
                        title="Trọng số thuật toán"
                        icon={FiSliders}
                        isOpen={sections.weights}
                        onToggle={() => toggleSection('weights')}
                    >
                        <div className="px-3 pb-3">
                            {weightItems.length ? (
                                <div className="space-y-3 pt-2">
                                    {weightItems.map((item) => (
                                        <div key={item.key}>
                                            <div className="flex justify-between text-xs mb-1.5">
                                                <span className="font-semibold text-brand-text-main">{item.label}</span>
                                                <span className="font-bold text-brand-accent bg-brand-accent-soft px-2 py-0.5 rounded-theme border border-brand-accent/40">
                                                    {item.value}%
                                                </span>
                                            </div>
                                            <input
                                                type="range"
                                                min="0"
                                                max="100"
                                                value={item.value}
                                                onChange={(e) => handleWeightChange(item.key, Number(e.target.value))}
                                                className="w-full h-2 bg-brand-surface rounded-lg appearance-none cursor-pointer accent-brand-accent hover:accent-brand-accent shadow-inner"
                                            />
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-xs text-brand-text-muted italic">Chưa cấu hình trọng số</p>
                            )}
                        </div>
                    </AccordionItem>
                </div>
            </div>

            <div className="flex flex-col gap-2.5 px-5 py-4 border-t-2 border-theme bg-brand-surface shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1),0_-2px_4px_-1px_rgba(0,0,0,0.06)] flex-shrink-0 z-10">
                <div className="flex gap-2.5">
                    <button
                        onClick={handlePreviewSchedule}
                        disabled={isBusy || schedulePhase !== 'editing'}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-brand-surface border-2 border-brand-accent text-brand-accent font-bold rounded-theme hover:bg-brand-accent-soft hover:border-brand-accent transition-all shadow-md hover:shadow-lg disabled:opacity-50 text-sm"
                    >
                        Preview
                    </button>

                    <button
                        onClick={handleSaveVersion}
                        title="Lưu cấu hình hiện tại vào version hiện tại"
                        disabled={isBusy || !canSave}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-success-600 text-white font-bold rounded-theme hover:bg-success-500 transition-all shadow-lg hover:shadow-xl active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                    >
                        Lưu
                    </button>

                    <div className="relative">
                        <button
                            onClick={() => setOpenDropdown(!openDropdown)}
                            className={`h-full aspect-square flex items-center justify-center border-2 border-theme bg-brand-surface rounded-theme text-brand-text-muted hover:text-brand-text-main hover:bg-brand-surface-soft transition-all shadow-md hover:shadow-lg ${openDropdown ? 'bg-brand-surface-soft ring-2 ring-brand-accent-soft border-brand-accent' : ''}`}
                            title="Tùy chọn khác"
                        >
                            <MdMoreVert size={20} />
                        </button>

                        {openDropdown && (
                            <div className="absolute right-0 bottom-full mb-2.5 w-64 rounded-theme border-2 border-theme bg-brand-surface shadow-2xl z-20 overflow-hidden origin-bottom-right animate-in fade-in zoom-in-95 duration-200">
                                <button
                                    onClick={() => { handleSaveAsNewVersion(); setOpenDropdown(false); }}
                                    disabled={isBusy || !versionName.trim()}
                                    className="w-full text-left px-4 py-3 text-sm text-brand-text-main hover:bg-brand-accent-soft hover:text-brand-accent border-b-2 border-theme disabled:opacity-50 transition-all"
                                >
                                    <div className="font-bold text-sm mb-0.5">Lưu thành phiên bản mới</div>
                                    <div className="text-xs text-brand-text-muted font-normal">Tạo bản sao mới từ cấu hình này</div>
                                </button>
                                <button
                                    onClick={() => { handleSaveAsOfficialVersion(); setOpenDropdown(false); }}
                                    disabled={isBusy || !versionName.trim()}
                                    className="w-full text-left px-4 py-3 text-sm text-brand-text-main hover:bg-success-500/10 hover:text-success-300 disabled:opacity-50 transition-all"
                                >
                                    <div className="font-bold text-sm mb-0.5">Đặt thành phiên bản hiện hành</div>
                                    <div className="text-xs text-brand-text-muted font-normal">Đặt làm lịch thi đấu Main trước khi publish</div>
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Venue Modal */}
            <PortalModal isOpen={isVenueModalOpen} onClose={handleCloseVenueModal} className="max-w-md w-full mx-4">
                <div className="bg-brand-surface rounded-theme shadow-xl p-6 border border-theme">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-bold text-brand-text-main">
                            {editingVenueId ? 'Sửa sân vận động' : 'Thêm sân vận động'}
                        </h3>
                        <button
                            onClick={handleCloseVenueModal}
                            className="text-brand-text-muted hover:text-brand-text-main transition"
                        >
                            <BsX size={24} />
                        </button>
                    </div>
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-semibold text-brand-text-main mb-1">
                                Tên sân <span className="text-error-500">*</span>
                            </label>
                            <input
                                type="text"
                                value={venueForm.name}
                                onChange={(e) => setVenueForm({ ...venueForm, name: e.target.value })}
                                className="input-theme w-full text-sm"
                                placeholder="Ví dụ: Sân A"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-brand-text-main mb-1">
                                Số trận đồng thời tối đa <span className="text-error-500">*</span>
                            </label>
                            <input
                                type="number"
                                value={venueForm.maxConcurrentMatches}
                                onChange={(e) => setVenueForm({ ...venueForm, maxConcurrentMatches: parseInt(e.target.value, 10) || 1 })}
                                className="input-theme w-full text-sm"
                                min="1"
                            />
                        </div>
                        <div className="flex gap-2 pt-2">
                            <button
                                onClick={handleSaveVenue}
                                disabled={isBusy || !venueForm.name.trim() || venueForm.maxConcurrentMatches <= 0}
                                className="flex-1 px-4 py-2 bg-brand-accent text-brand-text-main font-semibold rounded-theme hover:bg-brand-accent-hover transition disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isBusy ? 'Đang lưu...' : 'Lưu'}
                            </button>
                            <button
                                onClick={handleCloseVenueModal}
                                className="flex-1 px-4 py-2 bg-brand-surface-soft text-brand-text-main font-semibold rounded-theme hover:bg-brand-surface transition border border-theme"
                            >
                                Hủy
                            </button>
                        </div>
                    </div>
                </div>
            </PortalModal>

        </div>
    );
};

