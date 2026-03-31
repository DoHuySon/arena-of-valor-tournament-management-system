import React from "react";
import { TournamentPrize } from "../..";
import GenericArrayEditor from "./GenericArrayEditor";

interface PrizesEditorProps {
    tournamentId: number | undefined;
    prizes: TournamentPrize[];
    onPrizesChange: (prizes: TournamentPrize[]) => void;
}

const PrizesEditor: React.FC<PrizesEditorProps> = ({
    tournamentId,
    prizes,
    onPrizesChange
}) => {
    return (
        <GenericArrayEditor<TournamentPrize>
            items={prizes.map(p => ({ ...p, tournamentId }))}
            onItemsChange={onPrizesChange}
            fields={[
                { name: 'prizeName', label: 'Tên giải thưởng', type: 'text', placeholder: 'Tên giải thưởng', required: true },
                { name: 'rank', label: 'Hạng', type: 'number', placeholder: 'Hạng', required: true, min: 1 },
                { name: 'amount', label: 'Giá trị (VNĐ)', type: 'number', placeholder: 'Giá trị (VNĐ)', required: true, min: 0 },
                { name: 'description', label: 'Mô tả', type: 'text', placeholder: 'Mô tả' }
            ]}
            itemName="giải thưởng"
            itemNamePlural="giải thưởng"
            getItemTitle={(prize) => prize.prizeName}
            createEmptyItem={() => ({
                tournamentId,
                prizeName: "",
                rank: undefined,
                amount: undefined,
                description: ""
            })}
            validateItem={(prize) => {
                if (!prize.prizeName || !prize.rank || !prize.amount) {
                    return "Vui lòng điền đầy đủ thông tin giải thưởng";
                }
                return null;
            }}
            renderItem={(prize) => (
                <div>
                    <p className="text-base font-semibold text-brand-text-main">
                        {prize.prizeName}
                    </p>
                    <p className="text-sm text-brand-text-muted">
                        Hạng {prize.rank} • {prize.amount.toLocaleString("vi-VN")} VNĐ
                    </p>
                    {prize.description && (
                        <p className="text-sm text-brand-text-muted">
                            {prize.description}
                        </p>
                    )}
                </div>
            )}
        />
    );
};

export default PrizesEditor;
