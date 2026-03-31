import React from 'react';

interface CardProps {
    children: React.ReactNode;
    className?: string;
}

export const Card: React.FC<CardProps> = ({ children, className = '' }) => (
    <div className={`bg-white rounded-xl shadow-xl transition-all duration-300 ${className}`}>
        {children}
    </div>
);