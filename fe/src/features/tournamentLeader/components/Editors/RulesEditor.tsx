import React from 'react';
import { FiPlus, FiTrash2, FiToggleLeft, FiToggleRight } from 'react-icons/fi';
import { TournamentRule, useConfirmDialog } from '../..';
import ConfirmModal from '../Common/ConfirmModal';

interface RulesEditorProps {
    tournamentId?: number;
    rules: TournamentRule[];
    onRulesChange: (rules: TournamentRule[]) => void;
}

const RulesEditor: React.FC<RulesEditorProps> = ({ rules, onRulesChange }) => {
    const { isOpen, data, openConfirm, closeConfirm, confirmAction } = useConfirmDialog<{
        index: number;
        ruleName: string;
    }>();

    // Rule configuration from Step5RegulationsRules
    const ruleKeyOptions = [
        { value: 'min_age', label: 'Độ tuổi nhỏ nhất', type: 'NUMBER' },
        { value: 'max_age', label: 'Độ tuổi lớn nhất', type: 'NUMBER' },
        { value: 'gender', label: 'Giới tính', type: 'ENUM' },
        { value: 'residence', label: 'Nơi cư trú', type: 'ARRAY' },
        { value: 'refund', label: 'Hoàn tiền trước thi đấu', type: 'NUMBER' },
        { value: 'ban', label: 'Cấm tuyển thủ vi phạm', type: 'BOOLEAN' },
        { value: 'min_team', label: 'Số lượng đội tối thiểu', type: 'NUMBER' },
    ];
    
    const handleAddRule = () => {
        const newRule: TournamentRule = {
            ruleKey: '',
            ruleType: 'STRING',
            value: '',
            description: '',
            isRequired: false
        };
        onRulesChange([...rules, newRule]);
    };

    const handleRemoveRule = (index: number) => {
        const rule = rules[index];
        const ruleName = ruleKeyOptions.find(opt => opt.value === rule.ruleKey)?.label || 'điều lệ này';
        openConfirm({ index, ruleName });
    };

    const executeDelete = () => {
        if (data) {
            const newRules = rules.filter((_, i) => i !== data.index);
            onRulesChange(newRules);
        }
    };

    const handleRuleChange = (index: number, field: keyof TournamentRule, value: any) => {
        const newRules = [...rules];
        newRules[index] = { ...newRules[index], [field]: value };
        onRulesChange(newRules);
    };

    const handleRuleKeyChange = (index: number, newRuleKey: string) => {
        const selectedOption = ruleKeyOptions.find(opt => opt.value === newRuleKey);
        const newRules = [...rules];
        
        // Update all fields at once
        newRules[index] = {
            ...newRules[index],
            ruleKey: newRuleKey,
            ruleType: (selectedOption?.type || 'STRING') as TournamentRule['ruleType'],
            value: selectedOption?.type === 'BOOLEAN' ? 'false' : ''
        };
        
        onRulesChange(newRules);
    };

    const toggleRequired = (index: number) => {
        const newRules = [...rules];
        newRules[index] = { ...newRules[index], isRequired: !newRules[index].isRequired };
        onRulesChange(newRules);
    };

    // Render value input based on rule type
    const renderValueInput = (rule: TournamentRule, index: number) => {
        switch (rule.ruleType) {
            case 'BOOLEAN':
                return (
                    <label className="relative inline-flex items-center cursor-pointer">
                        <input
                            type="checkbox"
                            checked={rule.value?.toLowerCase() === 'true'}
                            onChange={(e) => handleRuleChange(index, 'value', e.target.checked.toString())}
                            className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-brand-surface-secondary peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-brand-accent/30 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-brand-surface after:border-brand-border after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-accent"></div>
                    </label>
                );

            case 'NUMBER':
                const getPlaceholder = () => {
                    if (rule.ruleKey === 'refund') return '1-100 (%)';
                    if (rule.ruleKey === 'min_age' || rule.ruleKey === 'max_age') return '16-99';
                    if (rule.ruleKey === 'min_team') return 'Số đội tối thiểu';
                    return 'Nhập số';
                };

                return (
                    <input
                        type="number"
                        value={rule.value}
                        onChange={(e) => handleRuleChange(index, 'value', e.target.value)}
                        placeholder={getPlaceholder()}
                        min={rule.ruleKey === 'refund' ? 1 : (rule.ruleKey === 'min_age' || rule.ruleKey === 'max_age') ? 16 : undefined}
                        max={rule.ruleKey === 'refund' ? 100 : (rule.ruleKey === 'min_age' || rule.ruleKey === 'max_age') ? 99 : undefined}
                        className="w-full px-3 py-2 border border-brand-border rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-accent text-sm bg-brand-surface text-brand-text-main"
                    />
                );

            case 'ENUM':
                return (
                    <select
                        value={rule.value}
                        onChange={(e) => handleRuleChange(index, 'value', e.target.value)}
                        className="w-full px-3 py-2 border border-brand-border rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-accent text-sm bg-brand-surface text-brand-text-main"
                    >
                        <option value="male">Nam</option>
                        <option value="female">Nữ</option>
                    </select>
                );

            case 'ARRAY':
                return (
                    <input
                        type="text"
                        value={rule.value}
                        onChange={(e) => handleRuleChange(index, 'value', e.target.value)}
                        placeholder="VD: vietnam,asia (ngăn cách bằng dấu phẩy)"
                        className="w-full px-3 py-2 border border-brand-border rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-accent text-sm bg-brand-surface text-brand-text-main"
                    />
                );

            default:
                return (
                    <input
                        type="text"
                        value={rule.value}
                        onChange={(e) => handleRuleChange(index, 'value', e.target.value)}
                        placeholder="Nhập giá trị"
                        className="w-full px-3 py-2 border border-brand-border rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-accent text-sm bg-brand-surface text-brand-text-main"
                    />
                );
        }
    };

    return (
        <div className="space-y-4">
            <ConfirmModal
                isOpen={isOpen}
                title="Xác nhận xóa điều lệ"
                message={
                    <>
                        Bạn có chắc chắn muốn xóa điều lệ{" "}
                        <span className="font-semibold text-brand-text-main">"{data?.ruleName}"</span>?
                        <br />
                        <span className="text-red-600 dark:text-red-400 font-medium">Hành động này không thể hoàn tác!</span>
                    </>
                }
                onConfirm={() => confirmAction(executeDelete)}
                onCancel={closeConfirm}
            />

            <div className="mb-4">
                <h3 className="text-xl font-bold text-brand-text-main">Điều lệ giải đấu</h3>
            </div>

            {rules.length === 0 ? (
                <div className="text-center py-12 bg-brand-surface-soft rounded-lg border-2 border-dashed border-brand-border">
                    <p className="text-brand-text-muted mb-3">Chưa có điều lệ nào</p>
                    <button
                        type="button"
                        onClick={handleAddRule}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-lg transition-colors text-sm font-medium">
                    
                        <FiPlus className="w-4 h-4" />
                        Thêm điều lệ đầu tiên
                    </button>
                </div>
            ) : (
                <div className="space-y-4">
                    {rules.map((rule, index) => (
                        <div
                            key={index}
                            className="border-l-4 border-brand-accent bg-brand-surface p-4 rounded-lg hover:shadow-md transition-shadow border border-brand-border"
                        >
                            <div className="flex items-start gap-3">
                                {/* Number Badge */}
                                <span className="inline-flex items-center justify-center w-8 h-8 bg-brand-accent text-white rounded-full flex-shrink-0 text-sm font-bold">
                                    {index + 1}
                                </span>

                                <div className="flex-1 space-y-4">
                                    {/* Row 1: Rule Key */}
                                    <div>
                                        <label className="block text-sm font-medium text-brand-text-main mb-1">
                                            Loại quy tắc <span className="text-red-500">*</span>
                                        </label>
                                        <select
                                            value={rule.ruleKey || ''}
                                            onChange={(e) => handleRuleKeyChange(index, e.target.value)}
                                            className="w-full px-3 py-2 border border-brand-border rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-accent text-sm bg-brand-surface text-brand-text-main"
                                            required
                                        >
                                            <option value="">-- Chọn loại quy tắc --</option>
                                            {ruleKeyOptions.map(opt => (
                                                <option key={opt.value} value={opt.value}>
                                                    {opt.label}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    {/* Row 2: Value Input (Dynamic based on type) */}
                                    <div>
                                        <label className="block text-sm font-medium text-brand-text-main mb-1">
                                            Giá trị <span className="text-red-500">*</span>
                                        </label>
                                        {renderValueInput(rule, index)}
                                    </div>

                                    {/* Row 3: Description */}
                                    <div>
                                        <label className="block text-sm font-medium text-brand-text-main mb-1">
                                            Mô tả (Gợi ý)
                                        </label>
                                        <textarea
                                            value={rule.description || ''}
                                            onChange={(e) => handleRuleChange(index, 'description', e.target.value)}
                                            placeholder="Mô tả chi tiết về quy tắc này..."
                                            rows={3}
                                            className="w-full px-3 py-2 border border-brand-border rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-accent text-sm resize-none bg-brand-surface text-brand-text-main"
                                        />
                                    </div>

                                    {/* Row 4: Actions and Toggle */}
                                    <div className="flex items-center justify-between pt-2 border-t border-brand-border">
                                        <button
                                            type="button"
                                            onClick={() => toggleRequired(index)}
                                            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg transition-all text-sm font-medium shadow-sm ${
                                                rule.isRequired
                                                    ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 hover:bg-green-200 dark:hover:bg-green-900/50 border border-green-300 dark:border-green-700'
                                                    : 'bg-brand-surface-secondary text-brand-text-muted hover:bg-brand-surface-hover border border-brand-border'
                                            }`}>
                                        
                                            {rule.isRequired ? (
                                                <>
                                                    <FiToggleRight className="w-5 h-5" />
                                                    Bật
                                                </>
                                            ) : (
                                                <>
                                                    <FiToggleLeft className="w-5 h-5" />
                                                    Tắt
                                                </>
                                            )}
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => handleRemoveRule(index)}
                                            className="inline-flex items-center gap-2 px-4 py-2 bg-red-100 hover:bg-red-200 text-red-700 rounded-lg transition-colors text-sm font-medium border border-red-300"
                                        >
                                            <FiTrash2 className="w-4 h-4" />
                                            Xóa
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                    
                    {/* Add Rule Button Below List */}
                    <button
                        type="button"
                        onClick={handleAddRule}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-lg transition-colors text-sm font-medium shadow-sm">
                    
                        <FiPlus className="w-4 h-4" />
                        Thêm điều lệ
                    </button>
                </div>
            )}

            {rules.length > 0 && (
                <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/20 border-l-4 border-blue-500 dark:border-blue-600 rounded-lg">
                    <div className="space-y-2">
                        <p className="text-sm text-blue-800 dark:text-blue-300">
                            <span className="font-semibold">Lưu ý:</span> Các quy tắc được đánh dấu "Bắt buộc" sẽ được kiểm tra khi đội đăng ký tham gia giải đấu.
                        </p>
                        <p className="text-xs text-brand-text-muted">
                            <span className="font-semibold">Hoàn tiền:</span> Với chính sách hoàn tiền trước khi giải đấu diễn ra là người chơi hủy đăng ký trong khoảng từ trước ngày đóng đơn đăng ký.
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
};

export default RulesEditor;
