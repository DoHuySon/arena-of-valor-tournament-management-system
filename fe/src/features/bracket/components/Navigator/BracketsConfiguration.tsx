import React, { useState, useEffect, useCallback } from 'react';
import { useConfig, useHistory } from '../../contexts';
import { useBracket } from '../../contexts/BracketContext';
import { SeedingMethod, BracketConfig, Team, SeedTeam } from '../../types';

// Icons (Sử dụng React Icons theo yêu cầu)
import {
    MdSettings,
    MdGroup,
    MdAdd,
    MdDelete,
    MdArrowUpward,
    MdArrowDownward,
    MdCheckCircle,
    MdMoreVert
} from 'react-icons/md';
import { AiOutlineQuestionCircle } from 'react-icons/ai';
import Tooltip from '@mui/material/Tooltip';
import { FiAlertCircle, FiChevronDown } from 'react-icons/fi';
import { AccordionItem } from '../../../../components/ui/AccordionItem';
import { bracketApiService } from '../../services/bracketApiService';

export const BracketsConfiguration: React.FC = () => {
    const {
        versions,
        selectedVersion,
        selectVersion,
        loadVersions,
        loadVersion,
        previewBracket,
        saveBracket,
        updateVersion,
        isLoading,
        availableTeams,
        loadAvailableTeams,
        bracketConfig,
        setCurrentBracketVersion,
    } = useConfig();
    const { tree, hasUnsavedChanges, markBracketDirty, resetBracketDirty, currentVersionId, phase, tournamentId, isLockedBracketVersion } = useBracket();

    // Local state cho cấu hình nhánh đấu
    const [config, setConfig] = useState<BracketConfig>({
        name: '',
        preferByeForSeededTeams: true,
        seedingMethod: 'TOP_SEED_VS_BOTTOM_SEED',
        seedTeams: [],
        randomFactor: 0,
    });

    const [isLoadingSeedTeams, setIsLoadingSeedTeams] = useState(false);
    const [nameError, setNameError] = useState<string | null>(null);
    const [openDropdown, setOpenDropdown] = useState(false);
    const { clear } = useHistory();

    // State quản lý đóng mở Accordion
    const [sections, setSections] = useState({
        general: true,
        seeds: true,
    });

    const toggleSection = (key: keyof typeof sections) => {
        setSections(prev => ({ ...prev, [key]: !prev[key] }));
    };

    // Track thay đổi
    const effectiveVersionId = selectedVersion?.id ?? currentVersionId ?? null;
    const applyConfigChange = useCallback(
        (updater: (prev: BracketConfig) => BracketConfig) => {
            setConfig((prev) => {
                const next = updater(prev);
                return next;
            });
            markBracketDirty();
        },
        [markBracketDirty]
    );
    const updateSeedTeams = useCallback(
        (updater: (prev: SeedTeam[]) => SeedTeam[]) => {
            applyConfigChange((prev) => ({
                ...prev,
                seedTeams: updater(prev.seedTeams),
            }));
        },
        [applyConfigChange]
    );

    // Load danh sách version cho dropdown khi mount
    useEffect(() => {
        loadVersions();
    }, [loadVersions]);

    // Load danh sách đội (nguồn cho seed) khi component mount
    useEffect(() => {
        if (availableTeams.length > 0) {
            return;
        }

        let cancelled = false;

        const fetchTeams = async () => {
            setIsLoadingSeedTeams(true);
            try {
                await loadAvailableTeams();
            } catch (error) {
                console.error('Failed to load available teams:', error);
            } finally {
                if (!cancelled) {
                    setIsLoadingSeedTeams(false);
                }
            }
        };

        fetchTeams();

        return () => {
            cancelled = true;
        };
    }, []);

    // Đồng bộ config local theo selectedVersion + bracketConfig từ backend
    // - Khi chưa có bracketConfig: tạo config rỗng (theo tên version)
    // - Khi đã có bracketConfig: dùng config từ backend nhưng chỉ giữ các seedTeams có seedNumber > 0
    useEffect(() => {
        if (!selectedVersion) {
            const emptyConfig: BracketConfig = {
                name: '',
                preferByeForSeededTeams: true,
                seedingMethod: 'TOP_SEED_VS_BOTTOM_SEED',
                seedTeams: [],
                randomFactor: 0,
            };
            setConfig(emptyConfig);
            resetBracketDirty();
            return;
        }

        if (!bracketConfig) {
            // Version đã chọn nhưng backend chưa trả config → giữ name, còn lại default
            const defaultConfig: BracketConfig = {
                name: selectedVersion.name || '',
                preferByeForSeededTeams: true,
                seedingMethod: 'TOP_SEED_VS_BOTTOM_SEED',
                seedTeams: [],
                randomFactor: 0,
            };
            setConfig(defaultConfig);
            return;
        }

        // Có config từ backend: seedTeams có thể chứa tất cả đội → lọc lại chỉ các đội thật sự là hạt giống
        const filteredConfig: BracketConfig = {
            ...bracketConfig,
            seedTeams: (bracketConfig.seedTeams || [])
                .filter((st) => st.seedNumber !== null && st.seedNumber !== undefined && st.seedNumber > 0)
                .sort((a, b) => (a.seedNumber as number) - (b.seedNumber as number)),
        };
        setConfig(filteredConfig);
        resetBracketDirty();
    }, [selectedVersion?.id, bracketConfig, resetBracketDirty]);

    // Helper function: Filter chỉ các seedTeams hợp lệ (seedNumber > 0)
    const filterValidSeedTeams = (seedTeams: SeedTeam[]): SeedTeam[] => {
        return seedTeams.filter((st) => st.seedNumber > 0);
    };

    // Các hàm xử lý
    const deriveSeedValue = (team: Team, fallback: number) =>
        team.seedNumber !== null && team.seedNumber !== undefined ? team.seedNumber : fallback;

    // Xử lý chọn phiên bản nhánh đấu
    const handleVersionSelect = async (e: React.ChangeEvent<HTMLSelectElement>) => {
        const versionIdStr = e.target.value;
        clear();
        if (!versionIdStr) {
            selectVersion(null);
            return;
        }
        // Convert string to number
        const versionId = Number(versionIdStr);
        const version = versions.find((v) => v.id === versionId);
        if (version) {
            // Load version để lấy tree, config, poolTeams
            await loadVersion(version.id);
        }
    };

    // Xử lý thêm đội hạt giống
    const handleAddSeedTeam = () => {
        // Chỉ xem các đội đã có seedNumber > 0 là "đã dùng" làm hạt giống
        const usedTeamIds = new Set(
            config.seedTeams
                .filter((st) => st.seedNumber > 0)
                .map((st) => st.id)
        );

        // Tìm team chưa có trong seedTeams (chưa có seedNumber)
        const nextTeam = availableTeams.find((team) => !usedTeamIds.has(team.id));

        if (!nextTeam || !nextTeam.id || !nextTeam.name) {
            console.warn('Cannot add seed team: team data is incomplete', nextTeam);
            return;
        }

        updateSeedTeams((prev) => {
            const nextSeed =
                prev.length > 0 ? Math.max(...prev.map((st) => st.seedNumber)) + 1 : 1;
            const newSeedTeam: SeedTeam = {
                id: Number(nextTeam.id),
                name: String(nextTeam.name),
                seedNumber: Number(nextSeed),
            };
            return [...prev, newSeedTeam].sort((a, b) => a.seedNumber - b.seedNumber);
        });
    };

    // Xử lý xóa đội hạt giống
    const handleRemoveSeedTeam = (index: number) => {
        updateSeedTeams((prev) =>
            prev
                .filter((_, i) => i !== index)
                .map((team, i) => ({ ...team, seedNumber: i + 1 }))
        );
    };

    // Xử lý di chuyển đội hạt giống
    const handleMoveSeedTeam = (index: number, direction: 'up' | 'down') => {
        const targetIndex = direction === 'up' ? index - 1 : index + 1;
        if (targetIndex < 0 || targetIndex >= config.seedTeams.length) return;

        updateSeedTeams((prev) => {
            const newSeedTeams = [...prev];
            [newSeedTeams[index], newSeedTeams[targetIndex]] = [
                newSeedTeams[targetIndex],
                newSeedTeams[index],
            ];
            return newSeedTeams.map((team, i) => ({ ...team, seedNumber: i + 1 }));
        });
    };

    // Xử lý thay đổi đội hạt giống
    const handleChangeSeedTeam = (index: number, teamId: number) => {
        const team = availableTeams.find((t) => t.id === teamId);
        if (!team || !team.id || !team.name) {
            console.warn('Cannot change seed team: team data is incomplete', team);
            return;
        }

        updateSeedTeams((prev) => {
            const newSeedTeams = [...prev];
            newSeedTeams[index] = {
                id: Number(team.id),
                name: String(team.name),
                seedNumber: Number(deriveSeedValue(team, index + 1)),
            };
            return newSeedTeams;
        });
    };

    const handleSaveAsOfficialVersion = async () => {
        if (!tree) {
            console.error('No tree to save');
            return;
        }
        clear();

        // Validate tên không được trống
        if (!config.name || !config.name.trim()) {
            setNameError('Vui lòng nhập tên hiển thị');
            return;
        }

        // Validate tên không được trùng với các version hiện có (trừ version hiện tại)
        const nameExists = versions.some((v) => v.name === config.name && v.id !== effectiveVersionId);
        if (nameExists) {
            setNameError('Tên phiên bản đã tồn tại. Vui lòng chọn tên khác.');
            return;
        }

        setNameError(null);

        try {
            // Chỉ gửi các team hạt giống (seedNumber > 0) khi lưu
            const filteredConfig: BracketConfig = {
                ...config,
                seedTeams: filterValidSeedTeams(config.seedTeams),
            };

            let savedVersionId: number;

            // Nếu đã có version (đang edit), update version
            if (effectiveVersionId) {
                await updateVersion(effectiveVersionId, filteredConfig);
                savedVersionId = effectiveVersionId;
            } else {
                // Nếu chưa có version, tạo mới
                await saveBracket(filteredConfig);
                // Reload versions để lấy version mới tạo
                await loadVersions();
                // Lấy version vừa tạo (tìm theo name hoặc lấy version cuối cùng)
                const updatedVersions = await bracketApiService.loadVersions(tournamentId ?? undefined);
                const newVersion = updatedVersions.find((v) => v.name === config.name) || updatedVersions[updatedVersions.length - 1];
                if (!newVersion) {
                    throw new Error('Failed to find saved version');
                }
                savedVersionId = newVersion.id;
            }

            // Set làm current version
            await setCurrentBracketVersion(savedVersionId);

            resetBracketDirty();
        } catch (error) {
            console.error('Failed to save as official version:', error);
            throw error;
        }
    };

    // Xử lý lưu thành phiên bản mới
    const handleSaveAsNewVersion = async () => {
        if (!tree) {
            console.error('No tree to save');
            return;
        }
        clear();
        // Validate tên không được trùng với các version hiện có
        const nameExists = versions.some((v) => v.name === config.name);
        if (nameExists) {
            setNameError('Tên phiên bản đã tồn tại. Vui lòng chọn tên khác.');
            return;
        }

        setNameError(null);
        // Chỉ gửi các team hạt giống (seedNumber > 0) khi lưu
        const filteredConfig: BracketConfig = {
            ...config,
            seedTeams: filterValidSeedTeams(config.seedTeams),
        };
        await saveBracket(filteredConfig);
        // Reset config sau khi lưu
        setConfig({
            name: '',
            preferByeForSeededTeams: true,
            seedingMethod: 'TOP_SEED_VS_BOTTOM_SEED',
            seedTeams: [],
            randomFactor: 0,
        });
        resetBracketDirty();
    };

    // Xử lý lưu thay đổi vào version hiện tại
    const handleSaveChanges = async () => {
        if (!effectiveVersionId || !tree) {
            console.error('No version or tree to save');
            return;
        }
        clear();
        // Chỉ gửi các team hạt giống (seedNumber > 0) khi lưu
        const filteredConfig: BracketConfig = {
            ...config,
            seedTeams: filterValidSeedTeams(config.seedTeams),
        };
        // Update version hiện tại với config và tree hiện tại
        await updateVersion(effectiveVersionId, filteredConfig);
    };

    // Xử lý xem trước nhánh đấu - chỉ thay tree, không đổi version
    const handlePreview = () => {
        clear();
        // Chỉ gửi các team hạt giống (seedNumber > 0) khi preview
        const filteredConfig: BracketConfig = {
            ...config,
            seedTeams: filterValidSeedTeams(config.seedTeams),
        };
        previewBracket(filteredConfig, selectedVersion?.id);
    };

    const isLockedPhase = phase === 'LOCKED';
    // Nếu bracket đã disable, không cho chỉnh sửa
    if (isLockedPhase) {
        return (
            <div className="h-full flex flex-col items-center justify-center p-6 bg-brand-surface-soft text-center border-l border-theme">
                <div className="w-16 h-16 bg-brand-surface rounded-full flex items-center justify-center mb-4 border border-theme">
                    <MdCheckCircle className="text-brand-text-muted" size={32} />
                </div>
                <p className="text-lg font-bold text-brand-text-main mb-1">Nhánh đấu đã được khóa</p>
                <p className="text-sm text-brand-text-muted max-w-xs">
                    Không thể chỉnh sửa cấu hình khi giải đang ở trạng thái LOCKED.
                </p>
            </div>
        );
    }

    if (isLockedBracketVersion) {
        return (
            <div className="h-full flex flex-col items-center justify-center p-6 bg-brand-surface-soft text-center border-l border-theme">
                <div className="w-16 h-16 bg-brand-surface rounded-full flex items-center justify-center mb-4 border border-theme">
                    <MdCheckCircle className="text-brand-text-muted" size={32} />
                </div>
                <p className="text-lg font-bold text-brand-text-main mb-1">Bracket đã được khóa</p>
                <p className="text-sm text-brand-text-muted max-w-xs">
                    Không thể chỉnh sửa cấu hình sau khi bracket version đã được khóa.
                </p>
            </div>
        );
    }

    return (
        <div className="flex flex-col h-full w-full bg-brand-surface-soft border-l border-theme shadow-2xl">
            <div className="px-5 py-4 border-b-2 border-theme bg-brand-surface shadow-md flex-shrink-0">
                <div className="mb-3">
                    <label className="block text-xs font-bold text-brand-text-muted uppercase mb-1.5 tracking-wider">
                        Chọn phiên bản
                    </label>
                    <div className="flex items-center justify-between">
                        <div className="relative w-full max-w-[280px]">
                            <select
                                value={selectedVersion?.id || ''}
                                onChange={handleVersionSelect}
                                className="w-full appearance-none cursor-pointer bg-brand-surface-soft text-brand-text-main font-semibold text-sm pl-3 pr-9 py-2 rounded-theme border-2 border-theme hover:border-brand-accent hover:bg-brand-surface focus:outline-none focus:ring-2 focus:ring-brand-accent-soft focus:border-brand-accent focus:bg-brand-surface transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                            >
                                {versions.map((version) => {
                                    return (
                                        <option key={version.id} value={version.id}>
                                            {version.name} {version.isOfficial ? '(Hiện hành)' : ''}
                                        </option>
                                    );
                                })}
                            </select>
                            <div className="absolute inset-y-0 right-0 flex items-center px-2.5 pointer-events-none text-brand-text-muted">
                                <FiChevronDown size={16} />
                            </div>
                        </div>
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-bold text-brand-text-muted uppercase mb-1.5 tracking-wider">
                        Tên hiển thị
                    </label>
                    <input
                        type="text"
                        value={config.name}
                        onChange={(e) => {
                            applyConfigChange((prev) => ({ ...prev, name: e.target.value }));
                            setNameError(null);
                        }}
                        placeholder="Ví dụ: Nhánh đấu Chính Thức 2025"
                        className={`w-full px-3 py-2 bg-brand-surface border-2 rounded-theme text-sm font-medium text-brand-text-main focus:outline-none focus:ring-2 focus:ring-brand-accent-soft transition-all shadow-sm ${nameError ? 'border-error-500 focus:ring-error-500/30 focus:border-error-500' : 'border-theme focus:border-brand-accent'
                            }`}
                    />
                    {nameError && (
                        <p className="mt-1.5 text-xs text-error-300 flex items-center gap-1.5 font-medium">
                            <FiAlertCircle size={13} /> {nameError}
                        </p>
                    )}
                </div>
            </div>

            {/* 2. Scrollable Content: Accordions */}
            <div className="flex-1 overflow-y-auto custom-scrollbar bg-brand-bg-main p-3 space-y-3">

                {/* -- SECTION: Cấu hình chung -- */}
                <div className="bg-brand-surface rounded-xl border-2 border-theme shadow-lg overflow-hidden">
                    <AccordionItem
                        title="Cấu hình chung"
                        icon={MdSettings}
                        isOpen={sections.general}
                        onToggle={() => toggleSection('general')}
                    >
                        <div className="px-3 pb-3 space-y-3">
                            {/* Method */}
                            <div>
                                <label className="block text-sm font-semibold text-brand-text-main mb-1.5">Phương pháp xếp cặp</label>
                                <div className="relative">
                                    <select
                                        value={config.seedingMethod}
                                        onChange={(e) =>
                                            applyConfigChange((prev) => ({
                                                ...prev,
                                                seedingMethod: e.target.value as SeedingMethod,
                                            }))
                                        }
                                        className="w-full px-3 py-2 bg-brand-surface border-2 border-theme rounded-theme text-sm font-medium text-brand-text-main focus:border-brand-accent focus:ring-2 focus:ring-brand-accent-soft focus:outline-none transition-all shadow-sm"
                                    >
                                        <option value="TOP_SEED_VS_BOTTOM_SEED">
                                            Hạt giống cao vs Thấp
                                        </option>
                                        <option value="RANDOM">Ghép ngẫu nhiên</option>
                                    </select>
                                </div>
                            </div>

                            {/* Prefer Bye Switch */}
                            <div className="flex items-center justify-between p-3 bg-brand-surface-soft border-2 border-theme rounded-theme shadow-sm">
                                <div className="flex-1 pr-3">
                                    <div className="text-sm font-bold text-brand-text-main mb-0.5">Ưu tiên Bye hạt giống</div>
                                    <div className="text-xs text-brand-text-muted">Hạt giống cao được ưu tiên miễn vòng đầu</div>
                                </div>
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={config.preferByeForSeededTeams}
                                        onChange={(e) =>
                                            applyConfigChange((prev) => ({
                                                ...prev,
                                                preferByeForSeededTeams: e.target.checked,
                                            }))
                                        }
                                        className="sr-only peer"
                                    />
                                    <div className="w-11 h-6 bg-brand-surface peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-brand-accent-soft rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-brand-surface after:border-theme after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-accent shadow-inner"></div>
                                </label>
                            </div>

                            {/* Random Factor (Conditional) */}
                            {config.seedingMethod === 'RANDOM' && (
                                <div className="p-3 bg-brand-accent-soft rounded-theme border-2 border-brand-accent/30 shadow-md">
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="text-sm font-bold text-brand-accent flex items-center gap-2">
                                            Hệ Số Random
                                            <Tooltip title="0: Không random, 1: Hoàn toàn random">
                                                <span className="cursor-help opacity-70 hover:opacity-100 transition-opacity"><AiOutlineQuestionCircle size={13} /></span>
                                            </Tooltip>
                                        </span>
                                        <span className="text-sm font-mono bg-brand-surface px-2.5 py-0.5 rounded-theme border-2 border-brand-accent/40 text-brand-accent font-bold shadow-sm">
                                            {config.randomFactor?.toFixed(2) || '0.00'}
                                        </span>
                                    </div>
                                    <input
                                        type="range"
                                        min="0"
                                        max="1"
                                        step="0.05"
                                        value={config.randomFactor || 0}
                                        onChange={(e) =>
                                            applyConfigChange((prev) => ({
                                                ...prev,
                                                randomFactor: parseFloat(e.target.value),
                                            }))
                                        }
                                        className="w-full h-2 bg-brand-surface rounded-lg appearance-none cursor-pointer accent-brand-accent shadow-inner"
                                    />
                                    <div className="flex justify-between text-xs text-brand-accent mt-1.5 font-semibold">
                                        <span>Ổn định</span>
                                        <span>Ngẫu nhiên</span>
                                    </div>
                                </div>
                            )}
                        </div>
                    </AccordionItem>
                </div>

                {/* -- SECTION: Đội Hạt Giống -- */}
                <div className="bg-brand-surface rounded-xl border-2 border-theme shadow-lg overflow-hidden">
                    <AccordionItem
                        title="Đội Hạt Giống"
                        icon={MdGroup}
                        isOpen={sections.seeds}
                        onToggle={() => toggleSection('seeds')}
                        // Badge hiển thị số đội đang là hạt giống (seedNumber > 0), không phải tổng số team
                        badge={config.seedTeams.filter((st) => st.seedNumber > 0).length}
                    >
                        <div className="px-3 pb-3 space-y-2.5">
                            <button
                                onClick={handleAddSeedTeam}
                                disabled={
                                    (isLoadingSeedTeams && availableTeams.length === 0) ||
                                    (availableTeams.length > 0 && (() => {
                                        // Chỉ coi những đội đã có seedNumber > 0 là "đã dùng"
                                        const usedTeamIds = new Set(
                                            config.seedTeams
                                                .filter((st) => st.seedNumber > 0)
                                                .map((st) => st.id)
                                        );
                                        return !availableTeams.some((t) => !usedTeamIds.has(t.id));
                                    })())
                                }
                                className="w-full py-2.5 border-2 border-dashed border-brand-accent bg-brand-accent-soft text-brand-accent text-sm font-bold rounded-theme hover:bg-brand-accent/20 hover:border-brand-accent transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                            >
                                <MdAdd size={16} />
                                {(isLoadingSeedTeams && availableTeams.length === 0) ? 'Đang tải...' : 'Thêm Hạt Giống'}
                            </button>

                            {config.seedTeams.length === 0 ? (
                                <div className="text-center py-4 text-brand-text-muted text-sm italic bg-brand-surface-soft rounded-theme border-2 border-dashed border-theme">
                                    Chưa có đội hạt giống nào
                                </div>
                            ) : (
                                <div className="space-y-2.5 mt-2">
                                    {config.seedTeams
                                        .filter((st) => st.seedNumber > 0)
                                        .sort((a, b) => a.seedNumber - b.seedNumber)
                                        .map((seedTeam, index) => (
                                            <div
                                                key={`${seedTeam.id}-${seedTeam.seedNumber}`}
                                                className="flex items-center gap-2.5 bg-brand-surface p-2.5 rounded-theme border-2 border-theme shadow-md group hover:border-brand-accent hover:shadow-lg transition-all"
                                            >
                                                <span className="shrink-0 w-7 h-7 flex items-center justify-center bg-brand-surface-soft text-brand-text-main text-xs font-bold rounded-theme border border-theme shadow-md">
                                                    #{seedTeam.seedNumber}
                                                </span>

                                                <select
                                                    value={seedTeam.id}
                                                    onChange={(e) => handleChangeSeedTeam(index, Number(e.target.value))}
                                                    className="flex-1 px-2.5 py-1.5 border-2 border-theme rounded-theme text-sm font-medium text-brand-text-main focus:border-brand-accent focus:ring-2 focus:ring-brand-accent-soft focus:outline-none transition-all shadow-sm"
                                                >
                                                    {availableTeams
                                                        .filter((team) => {
                                                            if (team.id === seedTeam.id) return true;
                                                            return !config.seedTeams.some((st) => st.id === team.id);
                                                        })
                                                        .map((team) => (
                                                            <option key={team.id} value={team.id}>
                                                                {team.name}
                                                            </option>
                                                        ))}
                                                </select>

                                                <div className="flex items-center gap-1">
                                                    <button
                                                        onClick={() => handleMoveSeedTeam(index, 'up')}
                                                        disabled={index === 0}
                                                        title="Di chuyển lên"
                                                        className="p-1.5 text-brand-text-muted hover:text-brand-accent hover:bg-brand-accent-soft rounded-theme disabled:opacity-40 transition-all shadow-sm"
                                                    >
                                                        <MdArrowUpward size={15} />
                                                    </button>
                                                    <button
                                                        onClick={() => handleMoveSeedTeam(index, 'down')}
                                                        disabled={index === config.seedTeams.length - 1}
                                                        title="Di chuyển xuống"
                                                        className="p-1.5 text-brand-text-muted hover:text-brand-accent hover:bg-brand-accent-soft rounded-theme disabled:opacity-40 transition-all shadow-sm"
                                                    >
                                                        <MdArrowDownward size={15} />
                                                    </button>
                                                    <button
                                                        onClick={() => handleRemoveSeedTeam(index)}
                                                        title="Xóa"
                                                        className="p-1.5 text-brand-text-muted hover:text-error-400 hover:bg-error-500/10 rounded-theme ml-1 transition-all shadow-sm"
                                                    >
                                                        <MdDelete size={15} />
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                </div>
                            )}
                        </div>
                    </AccordionItem>
                </div>
            </div>

            <div className="flex flex-col gap-2.5 px-5 py-4 border-t-2 border-theme bg-brand-surface shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1),0_-2px_4px_-1px_rgba(0,0,0,0.06)] flex-shrink-0 z-10">
                <div className="flex gap-2.5">
                    <button
                        onClick={handlePreview}
                        disabled={isLoading}
                        title="Xem preview nhánh đấu theo cấu hình hiện tại"
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-brand-surface border-2 border-brand-accent text-brand-accent font-bold rounded-theme hover:bg-brand-accent-soft hover:border-brand-accent transition-all shadow-md hover:shadow-lg disabled:opacity-50 text-sm"
                    >
                        Preview
                    </button>

                    <button
                        onClick={handleSaveChanges}
                        title="Lưu cấu hình hiện tại vào version hiện tại"
                        disabled={isLoading || !effectiveVersionId || !tree || !hasUnsavedChanges}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-success-600 text-white font-bold rounded-theme hover:bg-success-500 transition-all shadow-lg hover:shadow-xl active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                    >
                        Lưu lại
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
                                    disabled={isLoading || !tree || !config.name}
                                    className="w-full text-left px-4 py-3 text-sm text-brand-text-main hover:bg-brand-accent-soft hover:text-brand-accent border-b-2 border-theme disabled:opacity-50 transition-all"
                                >
                                    <div className="font-bold text-sm mb-0.5">Lưu thành phiên bản mới</div>
                                    <div className="text-xs text-brand-text-muted font-normal">Tạo bản sao mới từ cấu hình này</div>
                                </button>
                                <button
                                    onClick={() => { handleSaveAsOfficialVersion(); setOpenDropdown(false); }}
                                    disabled={isLoading || !tree || !config.name}
                                    className="w-full text-left px-4 py-3 text-sm text-brand-text-main hover:bg-success-500/10 hover:text-success-300 disabled:opacity-50 transition-all"
                                >
                                    <div className="font-bold text-sm mb-0.5">Đặt thành phiên bản hiện hành</div>
                                    <div className="text-xs text-brand-text-muted font-normal">Đặt làm nhánh đấu Main trước khi publish</div>
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};
