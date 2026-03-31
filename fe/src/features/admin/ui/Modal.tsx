import React from 'react';

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    children: React.ReactNode;
    size?: 'sm' | 'md' | 'lg' | 'xl' | '5xl';
}

export const Modal: React.FC<ModalProps> = ({
                                                isOpen,
                                                onClose,
                                                title,
                                                children,
                                                size = '5xl'
                                            }) => {
    if (!isOpen) return null;
    const sizeClasses = {
        'sm': 'max-w-sm',
        'md': 'max-w-md',
        'lg': 'max-w-lg max-h-120',
        'xl': 'max-w-3xl max-h-150',
        '5xl': 'max-w-5xl'
    };
    return (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className={`bg-white rounded-xl shadow-2xl w-full ${sizeClasses[size]} h-full md:h-[90vh] transform transition-all duration-300 scale-100 flex flex-col`}>
                <div className="flex justify-between items-center p-6 border-b border-gray-200 bg-indigo-50 rounded-t-xl flex-shrink-0">
                    <h3 className="text-2xl font-bold text-indigo-700">{title}</h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-indigo-600 transition-colors">
                        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                        </svg>
                    </button>
                </div>
                <div className="p-6 overflow-y-auto flex-grow">{children}</div>
            </div>
        </div>
    );
};