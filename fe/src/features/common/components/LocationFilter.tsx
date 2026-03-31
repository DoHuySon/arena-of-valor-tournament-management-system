import { useState, useEffect } from "react";
import { discoverAPI } from "../../../api/discoverAPI";

interface Season {
    id: number;
    name: string;
    startDate?: string;
    endDate?: string;
}

interface LocationFilterProps {
    onFilterChange?: (filters: {
        locations: string[];
        isFree: boolean | null;
        statuses: string[];
        seasonId: number | null;
    }) => void;
    seasons?: Season[];
}

const STATUS_OPTIONS = [
    { label: "Sắp mở đăng ký", value: "UPCOMING" },
    { label: "Đang mở đăng ký", value: "REGISTRATION_OPEN" },
    { label: "Đóng đăng ký", value: "REGISTRATION_CLOSE" },
    { label: "Đang thi đấu", value: "ONGOING" },
    { label: "Đã kết thúc", value: "COMPLETED" }
];

export const LocationFilter: React.FC<LocationFilterProps> = ({ onFilterChange, seasons = [] }) => {
    const [locations, setLocations] = useState<string[]>([]);
    const [selectedLocations, setSelectedLocations] = useState<string[]>([]);
    const [isFree, setIsFree] = useState<boolean | null>(null);
    const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
    const [selectedSeasonId, setSelectedSeasonId] = useState<number | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    // Load locations from API
    useEffect(() => {
        const loadLocations = async () => {
            setIsLoading(true);
            try {
                const locationsData = await discoverAPI.getLocations();
                const uniqueLocations = locationsData.map(loc => loc.location);
                setLocations(uniqueLocations);
            } catch (error) {
                console.error("Error loading locations:", error);
                setLocations([]);
            } finally {
                setIsLoading(false);
            }
        };

        loadLocations();
    }, []);

    const handleLocationToggle = (location: string) => {
        setSelectedLocations(prev => 
            prev.includes(location)
                ? prev.filter(loc => loc !== location)
                : [...prev, location]
        );
    };

    const handleStatusToggle = (status: string) => {
        setSelectedStatuses(prev => 
            prev.includes(status) 
                ? prev.filter(s => s !== status)
                : [...prev, status]
        );
    };

    const handleReset = () => {
        setSelectedLocations([]);
        setIsFree(null);
        setSelectedStatuses([]);
        setSelectedSeasonId(null);
        onFilterChange?.({
            locations: [],
            isFree: null,
            statuses: [],
            seasonId: null
        });
    };

    const handleApply = () => {
        onFilterChange?.({
            locations: selectedLocations,
            isFree: isFree,
            statuses: selectedStatuses,
            seasonId: selectedSeasonId
        });
    };

    return (
        <div className="p-4 space-y-4">
            {/* Season Section */}
            {seasons.length > 0 && (
                <>
                    <div>
                        <h4 className="text-brand-text-main text-sm font-semibold mb-3">Mùa giải</h4>
                        <div className="flex flex-wrap gap-2">
                            <button
                                onClick={() => setSelectedSeasonId(null)}
                                className={`
                                    px-4 py-2 rounded-full text-sm font-medium transition-colors
                                    ${selectedSeasonId === null
                                        ? 'bg-brand-accent text-white'
                                        : 'bg-brand-surface-soft text-brand-text-main hover:bg-brand-surface-hover'
                                    }
                                `}
                            >
                                Tất cả mùa giải
                            </button>
                            {seasons.map((season) => (
                                <button
                                    key={season.id}
                                    onClick={() => setSelectedSeasonId(season.id)}
                                    className={`
                                        px-4 py-2 rounded-full text-sm font-medium transition-colors
                                        ${selectedSeasonId === season.id
                                            ? 'bg-brand-accent text-white'
                                            : 'bg-brand-surface-soft text-brand-text-main hover:bg-brand-surface-hover'
                                        }
                                    `}
                                >
                                    {season.name}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div className="border-t border-brand-border"></div>
                </>
            )}
            {/* Location Section */}
            <div>
                <h4 className="text-brand-text-main text-sm font-semibold mb-3">Địa điểm tổ chức</h4>
                {isLoading ? (
                    <div className="text-brand-text-muted text-sm text-center py-4">Đang tải...</div>
                ) : (
                    <div className="flex flex-wrap gap-2">
                        <button
                            onClick={() => setSelectedLocations([])}
                            className={`
                                px-4 py-2 rounded-full text-sm font-medium transition-colors
                                ${selectedLocations.length === 0
                                    ? 'bg-brand-accent text-white'
                                    : 'bg-brand-surface-soft text-brand-text-main hover:bg-brand-surface-hover'
                                }
                            `}
                        >
                            Tất cả vị trí
                        </button>
                        {locations.map((location, index) => (
                            <button
                                key={index}
                                onClick={() => handleLocationToggle(location)}
                                className={`
                                    px-4 py-2 rounded-full text-sm font-medium transition-colors
                                    ${selectedLocations.includes(location)
                                        ? 'bg-brand-accent text-white'
                                        : 'bg-brand-surface-soft text-brand-text-main hover:bg-brand-surface-hover'
                                    }
                                `}
                            >
                                {location}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* Divider */}
            <div className="border-t border-brand-border"></div>

            {/* Fee Section */}
            <div>
                <h4 className="text-brand-text-main text-sm font-semibold mb-3">Lệ phí</h4>
                <div className="space-y-2">
                    <label className="flex items-center gap-3 cursor-pointer hover:bg-brand-surface-hover p-2 rounded-lg transition-colors">
                        <input
                            type="radio"
                            name="fee"
                            checked={isFree === true}
                            onChange={() => setIsFree(true)}
                            className="w-4 h-4 accent-brand-accent"
                        />
                        <span className="text-brand-text-main text-sm">Miễn phí</span>
                    </label>
                    <label className="flex items-center gap-3 cursor-pointer hover:bg-brand-surface-hover p-2 rounded-lg transition-colors">
                        <input
                            type="radio"
                            name="fee"
                            checked={isFree === false}
                            onChange={() => setIsFree(false)}
                            className="w-4 h-4 accent-brand-accent"
                        />
                        <span className="text-brand-text-main text-sm">Có lệ phí</span>
                    </label>
                    <label className="flex items-center gap-3 cursor-pointer hover:bg-brand-surface-hover p-2 rounded-lg transition-colors">
                        <input
                            type="radio"
                            name="fee"
                            checked={isFree === null}
                            onChange={() => setIsFree(null)}
                            className="w-4 h-4 accent-brand-accent"
                        />
                        <span className="text-brand-text-main text-sm">Tất cả</span>
                    </label>
                </div>
            </div>

            {/* Divider */}
            <div className="border-t border-brand-border"></div>

            {/* Status Section */}
            <div>
                <h4 className="text-brand-text-main text-sm font-semibold mb-3">Trạng thái</h4>
                <div className="flex flex-wrap gap-2">
                    <button
                        onClick={() => setSelectedStatuses([])}
                        className={`
                            px-4 py-2 rounded-full text-sm font-medium transition-colors
                            ${selectedStatuses.length === 0
                                ? 'bg-brand-accent text-white'
                                : 'bg-brand-surface-soft text-brand-text-main hover:bg-brand-surface-hover'
                            }
                        `}
                    >
                        Tất cả trạng thái
                    </button>
                    {STATUS_OPTIONS.map((status) => (
                        <button
                            key={status.value}
                            onClick={() => handleStatusToggle(status.value)}
                            className={`
                                px-4 py-2 rounded-full text-sm font-medium transition-colors
                                ${selectedStatuses.includes(status.value)
                                    ? 'bg-brand-accent text-white'
                                    : 'bg-brand-surface-soft text-brand-text-main hover:bg-brand-surface-hover'
                                }
                            `}
                        >
                            {status.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Action buttons */}
            <div className="flex gap-2 pt-4 border-t border-brand-border">
                <button
                    onClick={handleReset}
                    className="flex-1 px-4 py-2 border border-brand-border rounded-theme text-brand-text-main hover:bg-brand-surface-hover transition-colors text-sm"
                >
                    Thiết lập lại
                </button>
                <button
                    onClick={handleApply}
                    className="flex-1 px-4 py-2 bg-brand-accent rounded-theme text-white hover:bg-brand-accent/90 transition-colors text-sm font-medium"
                >
                    Áp dụng
                </button>
            </div>
        </div>
    );
};
