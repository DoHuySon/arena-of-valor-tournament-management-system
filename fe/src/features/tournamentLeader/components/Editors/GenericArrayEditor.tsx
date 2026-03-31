import React, { useState } from 'react';
import { useConfirmDialog } from '../..';
import { toast } from 'react-toastify';
import ConfirmModal from '../Common/ConfirmModal';
import RichTextEditor from '../Common/RichTextEditor';

interface Field {
    name: string;
    label: string;
    type: 'text' | 'number' | 'textarea' | 'datetime-local' | 'date' | 'richtext';
    placeholder?: string;
    required?: boolean;
    min?: number;
    maxLength?: number;
    rows?: number;
    height?: string; // For richtext editor
}

interface GenericArrayEditorProps<T extends { id?: number }> {
    items: T[];
    onItemsChange: (items: T[]) => void;
    fields: Field[];
    itemName: string; // "giải thưởng", "quy định", "mốc thời gian"
    itemNamePlural: string; // "giải thưởng", "quy định", "mốc thời gian"
    renderItem?: (item: T) => React.ReactNode;
    getItemTitle: (item: T) => string;
    createEmptyItem: () => Partial<T>;
    validateItem?: (item: Partial<T>) => string | null;
}

function GenericArrayEditor<T extends { id?: number }>({
    items,
    onItemsChange,
    fields,
    itemName,
    itemNamePlural,
    renderItem,
    getItemTitle,
    createEmptyItem,
    validateItem
}: GenericArrayEditorProps<T>) {
    const [newItem, setNewItem] = useState<Partial<T>>(createEmptyItem());
    const [editingIndex, setEditingIndex] = useState<number | null>(null);
    const [editingItem, setEditingItem] = useState<Partial<T>>({});
    
    // Store refs for date inputs
    const dateInputRefs = React.useRef<{ [key: string]: HTMLInputElement | null }>({});

    const { isOpen, data, openConfirm, closeConfirm, confirmAction } = useConfirmDialog();

    const handleAddItem = () => {
        const validationError = validateItem?.(newItem);
        if (validationError) {
            toast.error(validationError);
            return;
        }

        const tempItem = {
            ...newItem,
            id: Date.now()
        } as T;

        onItemsChange([...items, tempItem]);
        setNewItem(createEmptyItem());
        toast.success(`Đã thêm ${itemName}`);
    };

    const handleDeleteItem = (index: number) => {
        const item = items[index];
        openConfirm({ index, title: getItemTitle(item) });
    };

    const executeDelete = () => {
        if (data) {
            onItemsChange(items.filter((_, i) => i !== data.index));
            toast.success(`Đã xóa ${itemName}`);
        }
    };

    const handleEditItem = (index: number) => {
        setEditingIndex(index);
        setEditingItem(items[index]);
    };

    const handleUpdateItem = () => {
        if (editingIndex === null) return;

        const validationError = validateItem?.(editingItem);
        if (validationError) {
            toast.error(validationError);
            return;
        }

        const updatedItems = [...items];
        updatedItems[editingIndex] = {
            ...items[editingIndex],
            ...editingItem
        };
        onItemsChange(updatedItems);
        setEditingIndex(null);
        setEditingItem({});
        toast.success(`Cập nhật ${itemName} thành công`);
    };

    const handleCancelEdit = () => {
        setEditingIndex(null);
        setEditingItem({});
    };

    const hasPendingData = () => {
        return Object.values(newItem).some(value => 
            value !== undefined && value !== null && value !== '' && value !== 0
        );
    };

    const renderField = (field: Field, value: any, onChange: (name: string, value: any) => void, keyPrefix: string) => {
        const refKey = `${keyPrefix}-${field.name}`;
        
        const baseInputClasses = "px-3 py-2 border border-brand-border rounded-lg bg-brand-surface text-brand-text-main text-sm w-full focus:ring-2 focus:ring-brand-accent focus:border-brand-accent";
        // Remove number input spinners
        const numberInputClasses = `${baseInputClasses} [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none`;
        // Hide default calendar icon for date inputs
        const dateInputClasses = `${baseInputClasses} pr-10 [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0`;
        
        const inputClasses = field.type === 'number' 
            ? numberInputClasses
            : (field.type === 'datetime-local' || field.type === 'date')
            ? dateInputClasses
            : baseInputClasses;
        
        const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
            let val: any = e.target.value;
            
            if (field.type === 'number') {
                // Keep empty string as empty, otherwise convert to number
                val = e.target.value === '' ? '' : parseFloat(e.target.value);
            } else if (field.type === 'datetime-local' || field.type === 'date') {
                // For datetime-local and date, keep the value as is (empty string or valid date string)
                val = e.target.value;
            }
            
            onChange(field.name, val);
        };

        // Format datetime value for datetime-local input
        const formatDateTimeValue = (val: any) => {
            if (!val) return '';
            
            if (field.type === 'datetime-local') {
                // If it's already in the correct format (YYYY-MM-DDTHH:mm), return as is
                if (typeof val === 'string' && val.match(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/)) {
                    return val.slice(0, 16); // Ensure it's only YYYY-MM-DDTHH:mm
                }
                // Try to parse and format
                const date = new Date(val);
                if (!isNaN(date.getTime())) {
                    return date.toISOString().slice(0, 16);
                }
            } else if (field.type === 'date') {
                // If it's already in the correct format (YYYY-MM-DD), return as is
                if (typeof val === 'string' && val.match(/^\d{4}-\d{2}-\d{2}/)) {
                    return val.slice(0, 10);
                }
                // Try to parse and format
                const date = new Date(val);
                if (!isNaN(date.getTime())) {
                    return date.toISOString().slice(0, 10);
                }
            }
            return '';
        };

        if (field.type === 'richtext') {
            return (
                <div key={`${keyPrefix}-${field.name}`}>
                    <label className="block text-sm font-medium text-brand-text-main mb-1">
                        {field.label}
                    </label>
                    <RichTextEditor
                        value={value || ''}
                        onChange={(val) => onChange(field.name, val)}
                        placeholder={field.placeholder}
                        maxLength={field.maxLength}
                        height={field.height || '200px'}
                    />
                </div>
            );
        }

        if (field.type === 'textarea') {
            return (
                <div key={`${keyPrefix}-${field.name}`}>
                    <label className="block text-sm font-medium text-brand-text-main mb-1">
                        {field.label}
                    </label>
                    <textarea
                        placeholder={field.placeholder}
                        value={value || ''}
                        onChange={handleChange}
                        rows={field.rows || 4}
                        maxLength={field.maxLength}
                        className={inputClasses}
                        style={{ minHeight: field.rows ? `${field.rows * 24}px` : '100px' }}
                    />
                    {field.maxLength && (
                        <div className="text-sm text-brand-text-muted mt-1">
                            {`${(value?.length || 0)}/${field.maxLength} ký tự`}
                        </div>
                    )}
                </div>
            );
        }

        const inputValue = (field.type === 'datetime-local' || field.type === 'date')
            ? formatDateTimeValue(value) 
            : (field.type === 'number' ? (value === 0 || value === '' || value === null || value === undefined ? '' : value) : (value ?? ''));

        // Render date/datetime input with custom calendar icon
        if (field.type === 'datetime-local' || field.type === 'date') {
            // Get today's date in YYYY-MM-DD format
            const today = new Date().toISOString().split('T')[0];
            
            return (
                <div key={refKey}>
                    <label className="block text-sm font-medium text-brand-text-main mb-1">
                        {field.label}
                    </label>
                    <div className="relative">
                        <input
                            ref={(el) => { dateInputRefs.current[refKey] = el; }}
                            type={field.type}
                            placeholder={field.placeholder}
                            value={inputValue}
                            onChange={handleChange}
                            min={field.min !== undefined ? field.min : today}
                            step={field.type === 'datetime-local' ? 60 : undefined}
                            style={{ colorScheme: 'light' }}
                            className={inputClasses}
                        />
                        <svg 
                            onClick={() => dateInputRefs.current[refKey]?.showPicker()}
                            className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-brand-text-muted cursor-pointer hover:text-brand-accent" 
                            fill="none" 
                            stroke="currentColor" 
                            viewBox="0 0 24 24"
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                    </div>
                </div>
            );
        }

        return (
            <div key={`${keyPrefix}-${field.name}`}>
                <label className="block text-sm font-medium text-brand-text-main mb-1">
                    {field.label}
                </label>
                <input
                    type={field.type}
                    placeholder={field.placeholder}
                    value={inputValue}
                    onChange={handleChange}
                    min={field.min}
                    className={inputClasses}
                />
            </div>
        );
    };

    return (
        <div className="space-y-4">
            <ConfirmModal
                isOpen={isOpen}
                title={`Xác nhận xóa ${itemName}`}
                message={
                    <>
                        Bạn có chắc chắn muốn xóa {itemName}{" "}
                        <span className="font-semibold text-brand-text-main">"{data?.title}"</span>?
                        <br />
                        <span className="text-red-600 dark:text-red-400 font-medium">Hành động này không thể hoàn tác!</span>
                    </>
                }
                onConfirm={() => confirmAction(executeDelete)}
                onCancel={closeConfirm}
            />

            {/* Warning for pending data */}
            {hasPendingData() && (
                <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700 rounded-lg flex items-start gap-2">
                    <svg className="w-5 h-5 text-yellow-600 dark:text-yellow-400 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    <div className="flex-1">
                        <p className="text-sm font-medium text-yellow-800 dark:text-yellow-200">Bạn có dữ liệu chưa được thêm vào danh sách!</p>
                        <p className="text-sm text-yellow-700 dark:text-yellow-300 mt-1">Hãy ấn nút "Thêm {itemName}" trước khi cập nhật, hoặc dữ liệu sẽ bị mất.</p>
                    </div>
                </div>
            )}

            {/* Add New Item Form */}
            <div className="p-4 border border-brand-border rounded-lg bg-brand-surface-soft">
                <h4 className="text-base font-semibold text-brand-text-main mb-3">
                    Thêm {itemName} mới
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {fields.map(field => 
                        renderField(
                            field, 
                            (newItem as any)[field.name],
                            (name, value) => setNewItem({ ...newItem, [name]: value }),
                            'new'
                        )
                    )}
                </div>
                <button
                    type="button"
                    onClick={handleAddItem}
                    className="mt-3 px-4 py-2 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 flex items-center gap-2"
                >
                    + Thêm {itemName}
                </button>
            </div>

            {/* Items List */}
            <div className="space-y-2">
                <h4 className="text-base font-semibold text-brand-text-main">
                    Danh sách {itemNamePlural} ({items.length})
                </h4>
                {items.length === 0 ? (
                    <p className="text-brand-text-muted text-sm">Chưa có {itemNamePlural} nào</p>
                ) : (
                    items.map((item, index) => (
                        editingIndex === index ? (
                            <div
                                key={item.id || `item-${index}`}
                                className="p-4 border-2 border-brand-accent rounded-lg bg-brand-surface-soft"
                            >
                                <h5 className="text-base font-semibold text-brand-text-main mb-3">
                                    Chỉnh sửa {itemName}
                                </h5>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    {fields.map(field => 
                                        renderField(
                                            field,
                                            (editingItem as any)[field.name],
                                            (name, value) => setEditingItem({ ...editingItem, [name]: value }),
                                            'edit'
                                        )
                                    )}
                                </div>
                                <div className="flex gap-2 mt-3">
                                    <button
                                        type="button"
                                        onClick={handleUpdateItem}
                                        className="px-4 py-2 bg-brand-accent text-white text-sm rounded-lg hover:bg-brand-accent/90"
                                    >
                                        Lưu
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleCancelEdit}
                                        className="px-4 py-2 bg-brand-surface-secondary text-brand-text-main text-sm rounded-lg hover:bg-brand-surface-hover border border-brand-border"
                                    >
                                        Hủy
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div
                                key={item.id || `item-${index}`}
                                className="flex items-center justify-between p-3 border border-brand-border rounded-lg bg-brand-surface"
                            >
                                {renderItem ? (
                                    renderItem(item)
                                ) : (
                                    <div>
                                        <p className="text-base font-semibold text-brand-text-main">
                                            {getItemTitle(item)}
                                        </p>
                                    </div>
                                )}
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() => handleEditItem(index)}
                                        className="px-3 py-1 text-sm text-brand-accent hover:bg-brand-surface-hover rounded-lg transition-colors"
                                    >
                                        Sửa
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleDeleteItem(index)}
                                        className="px-3 py-1 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                                    >
                                        Xóa
                                    </button>
                                </div>
                            </div>
                        )
                    ))
                )}
            </div>
        </div>
    );
}

export default GenericArrayEditor;
