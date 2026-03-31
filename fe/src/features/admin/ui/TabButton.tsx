import React from 'react';

interface TabButtonProps<T extends string> {
    name: T;
    current: T;
    onClick: (name: T) => void;
    children: React.ReactNode;
}

export const TabButton = <T extends string>({
                                                name,
                                                current,
                                                onClick,
                                                children
                                            }: TabButtonProps<T>) => (
    <button
        onClick={() => onClick(name)}
        className={`px-4 py-3 text-sm font-semibold transition duration-150 ease-in-out -mb-px ${
            current === name
                ? 'border-b-2 border-indigo-600 text-indigo-600'
                : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
        }`}
    >
        {children}
    </button>
);