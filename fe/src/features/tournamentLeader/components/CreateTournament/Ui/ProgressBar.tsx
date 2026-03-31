// src/tournamentLeader/components/tournament/ui/ProgressBar.tsx
//import { FaExclamationTriangle, FaInfoCircle } from 'react-icons/fa';

interface Props {
    currentStep: number;
    goToStep: (step: number) => void;
    steps: readonly { id: number; title: string }[];
    visitedSteps: Set<number>;
    warningMessages?: { [step: number]: string };
    infoMessages?: { [step: number]: string };
}

export const ProgressBar = ({
                                currentStep,
                                goToStep,
                                steps,
                                visitedSteps,
                                warningMessages = {},
                                infoMessages = {}
                            }: Props) => {
    const totalSteps = steps.length;
    const progress = totalSteps > 1 ? ((currentStep - 1) / (totalSteps - 1)) * 100 : 0;

    return (
        <div className="mb-8 px-2">
            {/* Dòng tiến độ mỏng */}
            <div className="relative h-1 bg-brand-surface-soft rounded-full mb-6">
                <div
                    className="absolute top-0 left-0 h-full bg-brand-accent rounded-full transition-all duration-500 ease-out"
                    style={{ width: `${progress}%` }}
                />
            </div>

            <div className="flex justify-between">
                {steps.map(step => {
                    const isCurrent = step.id === currentStep;
                    const isVisited = visitedSteps.has(step.id);
                    const isClickable = true;
                    const hasWarning = !!warningMessages[step.id];
                    const hasInfo = !!infoMessages[step.id];
                    const isCompleted = isVisited && !hasWarning;

                    const getCircleClass = () => {
                        if (isCurrent) {
                            return 'bg-brand-accent border-4 border-brand-accent/40 text-white shadow-lg scale-125';
                        }
                        if (isCompleted) {
                            return 'bg-success-500/20 border-2 border-success-500/40 text-success-300';
                        }
                        if (isVisited) {
                            return 'bg-brand-surface-soft border-2 border-brand-accent text-brand-accent';
                        }
                        return 'bg-brand-surface-secondary text-brand-text-muted';
                    };

                    const getTextClass = () => {
                        if (isCurrent) {
                            return 'text-brand-accent font-bold';
                        }
                        if (isCompleted) {
                            return 'text-success-300';
                        }
                        if (isVisited) {
                            return 'text-brand-accent';
                        }
                        return 'text-brand-text-muted';
                    };

                    return (
                        <div
                            key={step.id}
                            className={`flex flex-col items-center relative ${
                                isClickable ? 'cursor-pointer' : 'cursor-not-allowed'
                            }`}
                            onClick={() => isClickable && goToStep(step.id)}
                        >
                            <div className="relative">
                                <div
                                    className={`w-9 h-9 rounded-full flex items-center justify-center font-medium transition-all ${getCircleClass()}`}
                                >
                                    {step.id}
                                </div>

                                {/*{hasWarning && (*/}
                                {/*    <FaExclamationTriangle className="absolute -top-1 -right-1 text-yellow-500 text-xs" />*/}
                                {/*)}*/}

                                {/*{hasInfo && !hasWarning && (*/}
                                {/*    <FaInfoCircle className="absolute -top-1 -right-1 text-blue-500 text-xs" />*/}
                                {/*)}*/}
                            </div>

                            <span
                                className={`text-xs mt-1 text-center font-medium transition-all ${getTextClass()} ${
                                    isCurrent ? 'underline decoration-2 decoration-brand-accent' : ''
                                }`}
                            >
                                {isCurrent ? 'ĐANG Ở ĐÂY' : step.title}
                            </span>

                            {/* GIỮ NGUYÊN CHÍNH XÁC YÊU CẦU CỦA BẠN */}
                            {hasWarning && (
                                <span className="text-xs text-error-300 mt-1 max-w-32 text-center block font-medium leading-tight">
                            {warningMessages[step.id].split(', ').slice(0, 2).join(', ')}
                                    {warningMessages[step.id].split(', ').length > 2 && '...'}
                        </span>
                            )}
                            {hasInfo && (
                                <span className="text-xs text-brand-accent mt-1 max-w-32 text-center block leading-tight">
                            {infoMessages[step.id].split(', ').slice(0, 2).join(', ')}
                                    {infoMessages[step.id].split(', ').length > 2 && '...'}
                        </span>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};