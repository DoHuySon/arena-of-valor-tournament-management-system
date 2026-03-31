import { createPortal } from 'react-dom';
import { useEffect, useState } from 'react';

interface PortalModalProps {
    children: React.ReactNode;
    isOpen: boolean;
    onClose: () => void;
    className?: string;
}

export default function PortalModal({ children, isOpen, onClose, className }: PortalModalProps) {
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
        return () => setMounted(false);
    }, []);

    if (!mounted || !isOpen) return null;

    return createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div
                className="fixed inset-0 bg-black/50 bg-black/70 ring-1 ring-white/10"
                onClick={onClose}
            />
            <div className={`relative z-50 ${className || ''}`}>
                {children}
            </div>
        </div>,
        document.body
    );
}