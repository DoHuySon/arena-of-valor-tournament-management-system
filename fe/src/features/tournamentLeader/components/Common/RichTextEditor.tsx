import React, { useMemo } from 'react';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';

interface RichTextEditorProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    maxLength?: number;
    height?: string;
    disabled?: boolean;
}

const RichTextEditor: React.FC<RichTextEditorProps> = ({
    value,
    onChange,
    placeholder = 'Nhập nội dung...',
    maxLength,
    height = '200px',
    disabled = false
}) => {
    const modules = useMemo(() => ({
        toolbar: [
            [{ 'header': [1, 2, 3, false] }],
            ['bold', 'italic', 'underline', 'strike'],
            [{ 'list': 'ordered'}, { 'list': 'bullet' }],
            [{ 'indent': '-1'}, { 'indent': '+1' }],
            [{ 'align': [] }],
            ['link'],
            [{ 'color': [] }, { 'background': [] }],
            ['clean']
        ]
    }), []);

    const formats = [
        'header',
        'bold', 'italic', 'underline', 'strike',
        'list', 'bullet', 'indent',
        'align',
        'link',
        'color', 'background'
    ];

    const handleChange = (content: string) => {
        // Strip HTML tags to get plain text for length validation
        const plainText = content.replace(/<[^>]*>/g, '').trim();
        
        if (maxLength && plainText.length > maxLength) {
            return; // Don't update if exceeds maxLength
        }
        
        onChange(content);
    };

    // Get plain text length for display
    const getPlainTextLength = () => {
        if (!value) return 0;
        return value.replace(/<[^>]*>/g, '').trim().length;
    };

    return (
        <div className="rich-text-editor-wrapper">
            <ReactQuill
                theme="snow"
                value={value || ''}
                onChange={handleChange}
                modules={modules}
                formats={formats}
                placeholder={placeholder}
                style={{ height }}
                readOnly={disabled}
            />
            {maxLength && (
                <div className="text-sm text-gray-500 mt-1 pt-12">
                    {`${getPlainTextLength()}/${maxLength} ký tự`}
                </div>
            )}
            <style>{`
                .rich-text-editor-wrapper .quill {
                    background: white;
                    border-radius: 0.5rem;
                }
                .rich-text-editor-wrapper .ql-container {
                    border-bottom-left-radius: 0.5rem;
                    border-bottom-right-radius: 0.5rem;
                    font-size: 14px;
                    min-height: ${height};
                }
                .rich-text-editor-wrapper .ql-toolbar {
                    border-top-left-radius: 0.5rem;
                    border-top-right-radius: 0.5rem;
                    background: #f9fafb;
                }
                .rich-text-editor-wrapper .ql-editor {
                    min-height: ${height};
                }
                .rich-text-editor-wrapper .ql-editor.ql-blank::before {
                    color: #9ca3af;
                    font-style: normal;
                }
                /* Dark mode support */
                .dark .rich-text-editor-wrapper .quill {
                    background: rgb(55 65 81);
                }
                .dark .rich-text-editor-wrapper .ql-toolbar {
                    background: rgb(31 41 55);
                    border-color: rgb(75 85 99);
                }
                .dark .rich-text-editor-wrapper .ql-container {
                    border-color: rgb(75 85 99);
                }
                .dark .rich-text-editor-wrapper .ql-editor {
                    color: white;
                }
                .dark .rich-text-editor-wrapper .ql-stroke {
                    stroke: #9ca3af;
                }
                .dark .rich-text-editor-wrapper .ql-fill {
                    fill: #9ca3af;
                }
                .dark .rich-text-editor-wrapper .ql-picker-label {
                    color: #9ca3af;
                }
            `}</style>
        </div>
    );
};

export default RichTextEditor;
