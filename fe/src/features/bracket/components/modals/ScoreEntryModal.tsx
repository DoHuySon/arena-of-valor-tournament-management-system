import React, { useState } from 'react';
import PortalModal from '../../../../components/ui/modal/PortalModal';
import { toast } from 'react-toastify';
import { FaImage, FaTimes } from 'react-icons/fa';

interface ScoreEntryModalProps {
    isOpen: boolean;
    onClose: () => void;
    teamAName: string;
    teamBName: string;
    currentScoreA: number;
    currentScoreB: number;
    onSubmit: (newScoreA: number, newScoreB: number, evidenceImages: File[], evidenceText: string) => Promise<void>;
}

export const ScoreEntryModal: React.FC<ScoreEntryModalProps> = ({
    isOpen,
    onClose,
    teamAName,
    teamBName,
    currentScoreA,
    currentScoreB,
    onSubmit,
}) => {
    const [selectedWinner, setSelectedWinner] = useState<'A' | 'B' | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [evidenceText, setEvidenceText] = useState('');
    const [evidenceImages, setEvidenceImages] = useState<File[]>([]);

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        if (files.length + evidenceImages.length > 5) {
            toast.error('Tối đa 5 ảnh bằng chứng');
            return;
        }
        setEvidenceImages([...evidenceImages, ...files]);
    };

    const handleRemoveImage = (index: number) => {
        setEvidenceImages(evidenceImages.filter((_, i) => i !== index));
    };

    const handleSubmit = async () => {
        if (!selectedWinner) {
            toast.error('Vui lòng chọn đội được ghi điểm');
            return;
        }

        if (!evidenceText.trim() && evidenceImages.length === 0) {
            toast.error('Vui lòng cung cấp kết quả trận đấu (văn bản hoặc hình ảnh)');
            return;
        }

        try {
            setIsSubmitting(true);

            const newScoreA = selectedWinner === 'A' ? currentScoreA + 1 : currentScoreA;
            const newScoreB = selectedWinner === 'B' ? currentScoreB + 1 : currentScoreB;

            await onSubmit(newScoreA, newScoreB, evidenceImages, evidenceText.trim());

            toast.success(`Đã ghi điểm cho ${selectedWinner === 'A' ? teamAName : teamBName}`);

            setSelectedWinner(null);
            setEvidenceText('');
            setEvidenceImages([]);
            onClose();
        } catch (error: any) {
            console.error('Failed to submit score:', error);
            toast.error(error?.response?.data?.message || 'Không thể ghi điểm');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleClose = () => {
        if (!isSubmitting) {
            setSelectedWinner(null);
            setEvidenceText('');
            setEvidenceImages([]);
            onClose();
        }
    };

    return (
        <PortalModal isOpen={isOpen} onClose={handleClose} className="w-full max-w-md">
            <div className="bg-brand-surface border border-theme rounded-theme overflow-hidden shadow-2xl">
                <div className="px-6 py-5 border-b border-theme bg-brand-surface-soft">
                    <h3 className="text-xl font-bold text-brand-text-main">Ghi điểm</h3>
                    <p className="text-xs text-brand-text-muted mt-1">Cập nhật tỉ số trận đấu</p>
                </div>
                <div className="px-6 py-5">

                <div className="mb-5">
                    <p className="text-sm font-semibold text-brand-text-main mb-4">Chọn đội được ghi điểm:</p>

                    <div className="space-y-3">
                        {/* Team A */}
                        <button
                            onClick={() => setSelectedWinner('A')}
                            disabled={isSubmitting}
                            className={`w-full px-5 py-4 rounded-theme border-2 transition-all ${selectedWinner === 'A'
                                ? 'border-brand-accent bg-brand-accent-soft text-brand-text-main'
                                : 'border-theme bg-brand-surface-soft text-brand-text-muted hover:border-brand-accent'
                                } ${isSubmitting ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                            <div className="flex items-center justify-between">
                                <div className="text-left">
                                    <p className="font-bold text-base">{teamAName}</p>
                                    <p className="text-xs text-brand-text-muted mt-1">
                                        Tỉ số hiện tại: <span className="text-brand-text-main font-bold text-sm">{currentScoreA}</span>
                                    </p>
                                </div>
                                {selectedWinner === 'A' && (
                                    <div className="px-3 py-1.5 bg-success-500/20 rounded-theme border border-success-500/30">
                                        <span className="text-sm font-bold text-success-300">
                                            +1 → {currentScoreA + 1}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </button>

                        {/* Team B */}
                        <button
                            onClick={() => setSelectedWinner('B')}
                            disabled={isSubmitting}
                            className={`w-full px-5 py-4 rounded-theme border-2 transition-all ${selectedWinner === 'B'
                                ? 'border-brand-accent bg-brand-accent-soft text-brand-text-main'
                                : 'border-theme bg-brand-surface-soft text-brand-text-muted hover:border-brand-accent'
                                } ${isSubmitting ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                            <div className="flex items-center justify-between">
                                <div className="text-left">
                                    <p className="font-bold text-base">{teamBName}</p>
                                    <p className="text-xs text-brand-text-muted mt-1">
                                        Tỉ số hiện tại: <span className="text-brand-text-main font-bold text-sm">{currentScoreB}</span>
                                    </p>
                                </div>
                                {selectedWinner === 'B' && (
                                    <div className="px-3 py-1.5 bg-success-500/20 rounded-theme border border-success-500/30">
                                        <span className="text-sm font-bold text-success-300">
                                            +1 → {currentScoreB + 1}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </button>
                    </div>
                </div>

                <div className="mb-5">
                    <label className="block text-sm font-semibold text-brand-text-main mb-2">
                        Ghi chú <span className="text-brand-text-muted font-normal">(tùy chọn)</span>
                    </label>
                    <textarea
                        value={evidenceText}
                        onChange={(e) => setEvidenceText(e.target.value)}
                        rows={3}
                        className="input-theme w-full text-sm resize-none"
                        placeholder="Ghi chú về kết quả trận đấu..."
                        disabled={isSubmitting}
                    />
                </div>

                <div className="mb-5">
                    <label className="block text-sm font-semibold text-brand-text-main mb-2">
                        Ảnh bằng chứng <span className="text-brand-text-muted font-normal">(tùy chọn, tối đa 5 ảnh)</span>
                    </label>
                    <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleImageUpload}
                        className="hidden"
                        id="evidence-upload"
                        disabled={isSubmitting || evidenceImages.length >= 5}
                    />
                    <label
                        htmlFor="evidence-upload"
                        className={`flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed rounded-theme cursor-pointer transition-all ${evidenceImages.length >= 5 || isSubmitting
                                ? 'border-theme bg-brand-surface-soft text-brand-text-muted cursor-not-allowed'
                                : 'border-brand-accent bg-brand-accent-soft text-brand-accent hover:bg-brand-accent-soft/50 hover:border-brand-accent'
                            }`}
                    >
                        <FaImage className="w-5 h-5" />
                        <span className="text-sm font-semibold">
                            {evidenceImages.length > 0
                                ? `${evidenceImages.length}/5 ảnh đã chọn`
                                : 'Chọn ảnh bằng chứng'}
                        </span>
                    </label>

                    {evidenceImages.length > 0 && (
                        <div className="mt-3 grid grid-cols-3 gap-2">
                            {evidenceImages.map((file, index) => (
                                <div key={index} className="relative group">
                                    <img
                                        src={URL.createObjectURL(file)}
                                        alt={`Evidence ${index + 1}`}
                                        className="w-full h-20 object-cover rounded-lg border border-white/10"
                                    />
                                    <button
                                        onClick={() => handleRemoveImage(index)}
                                        disabled={isSubmitting}
                                        className="absolute -top-2 -right-2 p-1 bg-error-600 hover:bg-error-500 rounded-full transition-colors disabled:opacity-50"
                                    >
                                        <FaTimes className="w-3 h-3 text-white" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="bg-brand-accent-soft border-l-4 border-brand-accent rounded-theme p-4 mb-5">
                    <p className="text-xs text-brand-text-main">
                        Mỗi lần ghi điểm sẽ cộng <span className="font-bold">1 điểm</span> vào đội được chọn
                    </p>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-theme">
                    <button
                        onClick={handleClose}
                        disabled={isSubmitting}
                        className="btn-outline-theme px-4 py-2.5 disabled:opacity-50 font-medium"
                    >
                        Hủy
                    </button>
                    <button
                        onClick={handleSubmit}
                        disabled={!selectedWinner || isSubmitting}
                        className="btn-primary-theme px-5 py-2.5 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
                    >
                        {isSubmitting && (
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current"></div>
                        )}
                        Xác nhận ghi điểm
                    </button>
                </div>
                </div>
            </div>
        </PortalModal>
    );
};
