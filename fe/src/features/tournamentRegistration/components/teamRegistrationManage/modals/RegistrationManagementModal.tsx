import { useState, useEffect, useCallback } from "react";

import { FiAward, FiX } from "react-icons/fi";
import { useTournamentContext } from "../../../../../context/TournamentContext";
import { useAuth } from "../../../../../context/AuthContext";
import { createPortal } from "react-dom";
import TeamBuilderStep from "../steps/TeamBuilderStep";
import FinalizeTeamReview from "./FinalizeTeamReview"; // Reuse for Step 2 for now

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onCloseAll?: () => void;
  teamId: number | null;
  registrationId: number | null;
  tournamentId: number;
  tournamentName?: string;
  initialStep?: number;
}

export default function RegistrationManagementModal({
  isOpen,
  onClose: originalOnClose,
  onCloseAll,
  teamId: initialTeamId,
  registrationId: initialRegistrationId,
  tournamentId,
  tournamentName,
  initialStep = 1,
}: Props) {
  const onClose = useCallback(() => {
      originalOnClose();
  }, [originalOnClose]);
  
  const { tournaments } = useTournamentContext();
  const { user } = useAuth();
  const [step, setStep] = useState(initialStep);
  const [currentTeamId, setCurrentTeamId] = useState<number | null>(initialTeamId);
  const [currentRegistrationId, setCurrentRegistrationId] = useState<number | null>(initialRegistrationId);

  const currentTournament = tournaments.find((t) => t.id === tournamentId);
  const displayTournamentName = tournamentName || currentTournament?.title || `Giải đấu #${tournamentId}`;
  const isFree = currentTournament?.registrationFee === 0;

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  const handleStep1Next = useCallback((regId: number) => {
    setCurrentRegistrationId(regId);
    setStep(2);
  }, []);

  const handleStep2Back = useCallback(() => {
    setStep(1);
  }, []);

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 bg-black/80 backdrop-blur-xs z-[70] flex items-center justify-center p-0">
      <div className="w-full h-full bg-[#09101f] border border-blue-900/40 rounded-none shadow-2xl overflow-hidden relative flex flex-col">
        
        {/* COMPACT HEADER */}
        <div className="relative z-50 bg-[#0b1426] border-b border-[#c8aa6e]/30 p-6 pb-0">
            {/* Close Button */}
            <button 
                onClick={onCloseAll || onClose}
                className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-full transition-colors z-[60]"
            >
                <FiX className="w-6 h-6" />
            </button>
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-[#010a13] border border-[#c8aa6e] rounded flex items-center justify-center">
                        <FiAward className="w-5 h-5 text-[#c8aa6e]" />
                    </div>
                    <div>
                        <h2 className="text-[10px] text-[#c8aa6e] font-bold uppercase tracking-widest mb-0.5">Đăng Ký Tham Gia</h2>
                        <h1 className="text-xl text-[#f0e6d2] font-bold tracking-wide">{displayTournamentName}</h1>
                    </div>
                </div>
            </div>

            {/* Steps */}
            <div className="flex items-center justify-center gap-4 pb-0">
                <div className={`flex items-center gap-2 px-6 py-3 border-b-2 transition-all ${step === 1 ? 'border-[#c8aa6e] text-[#f0e6d2]' : 'border-transparent text-slate-500'}`}>
                    <div className={`w-5 h-5 rounded-full font-bold flex items-center justify-center text-[10px] ${step === 1 ? 'bg-[#c8aa6e] text-[#010a13]' : 'bg-slate-800 text-slate-500'}`}>1</div>
                    <span className="text-[10px] font-bold uppercase tracking-wide">Xây Dựng Đội Hình</span>
                </div>
                <div className="w-12 h-[1px] bg-slate-700 mb-[-2px]"></div>
                <div className={`flex items-center gap-2 px-6 py-3 border-b-2 transition-all ${step === 2 ? 'border-[#c8aa6e] text-[#f0e6d2]' : 'border-transparent text-slate-500'}`}>
                    <div className={`w-5 h-5 rounded-full font-bold flex items-center justify-center text-[10px] ${step === 2 ? 'bg-[#c8aa6e] text-[#010a13]' : 'bg-slate-800 text-slate-500'}`}>2</div>
                    <span className="text-[10px] font-bold uppercase tracking-wide">{isFree ? 'Xác Nhận Đội Hình' : 'Thông Tin & Thanh Toán'}</span>
                </div>
            </div>
        </div>

        {/* CONTENT */}
        <div className="flex-1 overflow-hidden flex flex-col relative bg-[#09101f]">
            {step === 1 && (
                <TeamBuilderStep 
                    tournamentId={tournamentId}
                    teamId={currentTeamId}
                    setTeamId={setCurrentTeamId}
                    initialMode={initialTeamId ? 'EXISTING' : 'NEW'}
                    onNext={handleStep1Next}
                    onBack={onClose}
                    userId={user?.id ? Number(user.id) : undefined}
                />
            )}
            
            {step === 2 && currentTeamId && currentRegistrationId && (
                <FinalizeTeamReview 
                    tournamentId={tournamentId}
                    teamId={currentTeamId}
                    registrationId={currentRegistrationId}
                    teamName="" 
                    onBack={handleStep2Back}
                    onPaymentCreated={() => {}}
                    onClose={onCloseAll || onClose}
                    isEmbedded={true}
                />
            )}
        </div>
      </div>
    </div>,
    document.getElementById("modals-root")!
  );
}