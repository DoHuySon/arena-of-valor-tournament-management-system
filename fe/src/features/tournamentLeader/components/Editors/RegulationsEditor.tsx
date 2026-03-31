import React from 'react';
import { TournamentRegulation } from '../..';
import GenericArrayEditor from './GenericArrayEditor';

interface RegulationsEditorProps {
    tournamentId: number | undefined;
    regulations: TournamentRegulation[];
    onRegulationsChange: (regulations: TournamentRegulation[]) => void;
}

const RegulationsEditor: React.FC<RegulationsEditorProps> = ({
    tournamentId,
    regulations,
    onRegulationsChange
}) => {
    return (
        <GenericArrayEditor<TournamentRegulation>
            items={regulations.map(r => ({ ...r, tournamentId }))}
            onItemsChange={onRegulationsChange}
            fields={[
                { name: 'ruleTitle', label: 'Tiêu đề luật', type: 'text', placeholder: 'Tiêu đề luật', required: true },
                { name: 'ruleContent', label: 'Nội dung luật', type: 'richtext', placeholder: 'Nhập nội dung luật với định dạng...', required: true, maxLength: 5000, height: '250px' }
            ]}
            itemName="quy định"
            itemNamePlural="quy định"
            getItemTitle={(regulation) => regulation.ruleTitle}
            createEmptyItem={() => ({
                tournamentId,
                ruleTitle: "",
                ruleContent: ""
            })}
            validateItem={(regulation) => {
                if (!regulation.ruleTitle || !regulation.ruleContent) {
                    return "Vui lòng nhập tiêu đề và nội dung quy định";
                }
                return null;
            }}
            renderItem={(regulation) => (
                <div>
                    <p className="text-base font-semibold text-brand-text-main">
                        {regulation.ruleTitle}
                    </p>
                    <div 
                        className="text-sm text-brand-text-muted line-clamp-2"
                        dangerouslySetInnerHTML={{ __html: regulation.ruleContent }}
                    />
                </div>
            )}
        />
    );
};

export default RegulationsEditor;
