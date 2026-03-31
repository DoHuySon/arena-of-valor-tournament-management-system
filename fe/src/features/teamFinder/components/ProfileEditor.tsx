import React from 'react';

import PositionSelector from '../../tournamentRegistration/components/PositionSelector';

type PositionKey = "TOP" | "JUNGLE" | "MID" | "ADC" | "SUPPORT" | "ALL";
export interface ProfileEditorProps {
    mainPosition?: PositionKey | null;
    subPosition?: PositionKey | null;
    description?: string;
    editable?: boolean;
    onSave?: (data: { mainPosition: PositionKey | null; subPosition: PositionKey | null; description: string }) => void;
    onCancel?: () => void;
}

export const ProfileEditor: React.FC<ProfileEditorProps> = ({
    mainPosition,
    subPosition,
    description,
    editable = false,
    onSave,
    onCancel
}) => {
    const [editMode, setEditMode] = React.useState(false);
    const [position, setPosition] = React.useState<{ mainPosition: PositionKey | null; subPosition: PositionKey | null }>({
        mainPosition: mainPosition || null,
        subPosition: subPosition || null
    });
    const [desc, setDesc] = React.useState(description || "");

    React.useEffect(() => {
        setPosition({ mainPosition: mainPosition || null, subPosition: subPosition || null });
        setDesc(description || "");
    }, [mainPosition, subPosition, description]);

    const handleSave = () => {
        if (onSave) onSave({ ...position, description: desc });
        setEditMode(false);
    };
    const handleCancel = () => {
        setPosition({ mainPosition: mainPosition || null, subPosition: subPosition || null });
        setDesc(description || "");
        setEditMode(false);
        if (onCancel) onCancel();
    };

    return (
        <div className="space-y-4 text-xs">
            <div>
                <div className="flex items-center justify-between mb-2">
                    {editable && !editMode && (
                        <button className="px-3 py-1 rounded bg-blue-600 text-white text-xs font-medium" onClick={() => setEditMode(true)}>
                            Chỉnh sửa
                        </button>
                    )}
                </div>
                <div className="flex items-center gap-3 mb-2">
                    <PositionSelector
                        value={position}
                        onChange={editable && editMode ? setPosition : () => { }}
                    />
                </div>
                {editable && editMode ? (
                    <div className="bg-white/5 rounded-lg border border-white/10 p-2">
                        <textarea
                            className="w-full bg-transparent text-[11px] text-gray-300 outline-none resize-none"
                            rows={3}
                            value={desc}
                            onChange={e => setDesc(e.target.value)}
                            placeholder="Nhập mô tả về bạn..."
                            maxLength={120}
                        />
                        <div className="text-right text-[10px] text-gray-400">{desc.length}/120</div>
                        <div className="flex gap-2 mt-3">
                            <button className="px-3 py-1 rounded bg-green-600 text-white text-xs font-medium" onClick={handleSave}>Lưu</button>
                            <button className="px-3 py-1 rounded bg-gray-600 text-white text-xs font-medium" onClick={handleCancel}>Hủy</button>
                        </div>
                    </div>
                ) : (
                    desc && (
                        <div className="bg-white/5 rounded-lg border border-white/10 p-2">
                            <div className="text-[11px] text-gray-300 whitespace-pre-line">{desc}</div>
                        </div>
                    )
                )}
            </div>
        </div>
    );
}

// No edit mode, only readonly for team viewing
