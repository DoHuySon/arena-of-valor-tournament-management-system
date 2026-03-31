// src/tournamentLeader/components/tournament/ui/NavigationButtons.tsx
import { FaArrowLeft, FaArrowRight, FaTrophy } from 'react-icons/fa';

interface Props {
    currentStep: number;
    goPrev: () => void;
    goNext: () => void;
    isSubmitting: boolean;
}

export const NavigationButtons = ({
                                      currentStep,
                                      goPrev,
                                      goNext,
                                      isSubmitting,
                                  }: Props) => (
    <div className="flex justify-between mt-8">
        {/* Nút Quay lại */}
        {currentStep > 1 && (
            <button
                type="button"
                onClick={goPrev}
                className="px-6 py-3 btn-outline-theme rounded-theme flex items-center gap-2"
            >
                <FaArrowLeft /> Quay Lại
            </button>
        )}

        {/* Nút Tiếp theo (Step 1-4) */}
        {currentStep < 5 ? (
            <button
                type="button"
                onClick={(e) => {
                    e.preventDefault();
                    goNext();
                }}
                className="ml-auto px-6 py-3 btn-primary-theme rounded-theme flex items-center gap-2"
            >
                Tiếp Theo <FaArrowRight />
            </button>
        ) : (
            <button
                type="submit"
                disabled={isSubmitting}
                onClick={(e) => {
                    if (isSubmitting) e.preventDefault();
                }}
                className="ml-auto px-6 py-3 btn-primary-theme font-bold rounded-theme shadow-md flex items-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
            >
                <FaTrophy className="text-xl" />
                <span className="text-lg">
                    {isSubmitting ? 'Đang tạo...' : 'Tạo Giải Đấu Ngay'}
                </span>
            </button>
        )}
    </div>
);