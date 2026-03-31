import React from 'react';
import { TournamentTimeline } from '../..';
import GenericArrayEditor from './GenericArrayEditor';

interface TimelinesEditorProps {
    tournamentId: number | undefined;
    timelines: TournamentTimeline[];
    onTimelinesChange: (timelines: TournamentTimeline[]) => void;
}

const TimelinesEditor: React.FC<TimelinesEditorProps> = ({
    tournamentId,
    timelines,
    onTimelinesChange
}) => {
    return (
        <GenericArrayEditor<TournamentTimeline>
            items={timelines.map(t => ({ ...t, tournamentId }))}
            onItemsChange={onTimelinesChange}
            fields={[
                { name: 'title', label: 'Tiêu đề sự kiện', type: 'text', placeholder: 'Tên sự kiện', required: true },
                { name: 'startDate', label: 'Ngày bắt đầu', type: 'date', required: true },
                { name: 'endDate', label: 'Ngày kết thúc', type: 'date', required: false }
            ]}
            itemName="sự kiện"
            itemNamePlural="sự kiện"
            getItemTitle={(timeline) => timeline.title}
            createEmptyItem={() => ({
                tournamentId,
                title: "",
                startDate: "",
                endDate: ""
            })}
            validateItem={(timeline) => {
                if (!timeline.title || !timeline.startDate) {
                    return "Vui lòng điền đầy đủ thông tin sự kiện";
                }
                return null;
            }}
            renderItem={(timeline) => (
                <div>
                    <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs text-brand-text-muted">
                            {new Date(timeline.startDate).toLocaleDateString('vi-VN')}
                            {timeline.endDate && ` - ${new Date(timeline.endDate).toLocaleDateString('vi-VN')}`}
                        </span>
                    </div>
                    <p className="text-base font-semibold text-brand-text-main">
                        {timeline.title}
                    </p>
                </div>
            )}
        />
    );
};

export default TimelinesEditor;
