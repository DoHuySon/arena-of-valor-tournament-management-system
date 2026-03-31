import React from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'success';

interface ButtonProps {
    children: React.ReactNode;
    onClick?: () => void;
    className?: string;
    disabled?: boolean;
    variant?: ButtonVariant;
    type?: 'button' | 'submit' | 'reset';
}

export const Button: React.FC<ButtonProps> = ({
                                                  children,
                                                  onClick,
                                                  className = '',
                                                  disabled = false,
                                                  variant = 'primary',
                                                  type = 'button',
                                              }) => {
    const baseStyle = "px-4 py-2 rounded-lg font-semibold transition duration-200 ease-in-out shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed";
    let variantStyle = '';

    switch (variant) {
        case 'primary':
            variantStyle = 'bg-indigo-600 text-white hover:bg-indigo-700 focus:ring-4 focus:ring-indigo-300';
            break;
        case 'secondary':
            variantStyle = 'bg-gray-200 text-gray-800 hover:bg-gray-300 focus:ring-4 focus:ring-gray-300';
            break;
        case 'danger':
            variantStyle = 'bg-red-600 text-white hover:bg-red-700 focus:ring-4 focus:ring-red-300';
            break;
        case 'success':
            variantStyle = 'bg-green-600 text-white hover:bg-green-700 focus:ring-4 focus:ring-green-300';
            break;
    }

    return (
        <button
            type={type}
            onClick={onClick}
            disabled={disabled}
            className={`${baseStyle} ${variantStyle} ${className}`}
        >
            {children}
        </button>
    );
};