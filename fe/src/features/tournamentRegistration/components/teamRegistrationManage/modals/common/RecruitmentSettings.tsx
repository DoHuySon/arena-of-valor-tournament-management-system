import { useState, useEffect } from "react";
import { toast } from "react-toastify";
import { useAuth } from "../../../../../../context/AuthContext";
import tournamentRegistrationService from "../../../../services/tournamentRegistrationService";
import { FiSettings, FiCheck, FiX, FiInfo, FiTarget } from "react-icons/fi";
import MultiPositionSelector from "../../../MultiPositionSelector";

interface Props {
  tournamentId: number;
  teamId: number;
  initialIsRecruiting: boolean;
  initialPositions?: string[];
  initialDescription?: string;
  onRefresh: () => void;
}

export default function RecruitmentSettings({
  tournamentId,
  teamId,
  initialIsRecruiting,
  initialPositions = [],
  initialDescription = "",
  onRefresh,
}: Props) {
  const { user } = useAuth();
  const [isRecruiting, setIsRecruiting] = useState(initialIsRecruiting);
  const [isLoading, setIsLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);

  // Form State
  const [selectedPositions, setSelectedPositions] = useState<string[]>(initialPositions);
  const [description, setDescription] = useState(initialDescription);
  const [isSaving, setIsSaving] = useState(false);

  // Sync local state with props when props change
  useEffect(() => {
    console.log('🔄 RecruitmentSettings: initialIsRecruiting changed to', initialIsRecruiting);
    setIsRecruiting(initialIsRecruiting);
  }, [initialIsRecruiting]);

  // Sync form data ONLY when modal first opens (not on props change while modal is open)
  useEffect(() => {
    if (showModal) {
        console.log('📝 RecruitmentSettings Modal Opened - Syncing form data:', {
            positions: initialPositions,
            description: initialDescription,
            isRecruiting: initialIsRecruiting
        });
        setSelectedPositions(initialPositions || []);
        setDescription(initialDescription || "");
    }
    // Only depend on showModal - sync only when modal opens, not when props change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showModal]);

  const handleToggle = async () => {
    if (!user) {
      toast.error("Vui lòng đăng nhập lại.");
      return;
    }

    // If turning ON, open modal to confirm settings first
    if (!isRecruiting) {
      setShowModal(true);
      return;
    }

    // If turning OFF, just do it
    setIsLoading(true);
    try {
      await tournamentRegistrationService.toggleRecruitingStatus(
        tournamentId,
        teamId,
        { isRecruiting: false }
      );
      setIsRecruiting(false);
      toast.success("Đã đóng tuyển thành viên.");
      onRefresh();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Cập nhật thất bại.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (selectedPositions.length === 0) {
      toast.warn("Vui lòng chọn ít nhất 1 vị trí cần tuyển!");
      return;
    }

    const finalDescription = description.trim() || "Tuyển thành viên tham gia giải đấu";
    
    // Dirty check: If nothing changed and already recruiting, just close
    const isPositionsChanged = 
        selectedPositions.length !== initialPositions.length || 
        !selectedPositions.every(p => initialPositions.includes(p));
    
    const isDescriptionChanged = description !== initialDescription;

    if (isRecruiting && !isPositionsChanged && !isDescriptionChanged) {
        setShowModal(false);
        return;
    }

    setIsSaving(true);
    try {
      await tournamentRegistrationService.toggleRecruitingStatus(
        tournamentId,
        teamId,
        { 
            isRecruiting: true,
            positionsNeeded: selectedPositions.filter(p => p !== 'ALL'),
            description: finalDescription
        }
      );
      setIsRecruiting(true);
      toast.success("Đã cập nhật cài đặt tuyển quân.");
      setShowModal(false);
      onRefresh();
    } catch (error: any) {
      console.error("Save recruitment settings failed:", error);
      toast.error(error?.response?.data?.message || "Lưu thất bại.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <div className="bg-gray-800/40 border border-gray-700/40 rounded-md p-2 flex items-center justify-between">
        <div>
          <h4 className="font-semibold text-white text-xs flex items-center gap-1">
            Tuyển thành viên
          </h4>
          <p className="text-[10px] text-gray-400 mt-0.5">
            {isRecruiting ? "Đang mở." : "Bật để tìm thành viên."}
          </p>
        </div>
        
        <div className="flex items-center gap-1">
            <button
                onClick={() => setShowModal(true)}
                className="p-1 rounded-full hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
                title="Cài đặt"
            >
                <FiSettings size={16} />
            </button>

            <button
                onClick={handleToggle}
                disabled={isLoading}
                type="button"
                className={`relative inline-flex h-4 w-8 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 focus:ring-offset-gray-900 ${
                isRecruiting ? "bg-green-500" : "bg-gray-600"
                }`}
            >
                <span
                aria-hidden="true"
                className={`pointer-events-none inline-block h-3 w-3 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    isRecruiting ? "translate-x-4" : "translate-x-0"
                }`}
                />
            </button>
        </div>
      </div>

      {/* MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-[#020617]/80 backdrop-blur-md" onClick={() => setShowModal(false)}></div>
            <div className="w-full max-w-md bg-[#0b101b] border border-[#c8aa6e]/30 rounded-xl shadow-2xl relative z-10 flex flex-col max-h-[85vh] animate-fade-in overflow-hidden">
                
                {/* Header */}
                <div className="p-5 border-b border-[#c8aa6e]/30 flex justify-between items-center bg-[#0b1426]">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-[#1e2328] border border-[#c8aa6e] rounded flex items-center justify-center text-[#c8aa6e]">
                            <FiSettings size={18} />
                        </div>
                        <div>
                            <h3 className="text-sm font-bold text-[#f0e6d2] uppercase tracking-wide">Cài đặt tuyển quân</h3>
                            <p className="text-[10px] text-slate-400">Vị trí và yêu cầu</p>
                        </div>
                    </div>
                    <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-white transition-colors p-1"><FiX size={24}/></button>
                </div>

                {/* Body */}
                <div className="p-6 overflow-y-auto custom-scrollbar space-y-5 bg-[#010a13]/50">
                    
                    {/* Positions */}
                    <div>
                        <label className="block text-xs font-bold text-[#f0e6d2] mb-3 flex items-center gap-2 uppercase tracking-wide">
                            <FiTarget className="text-[#c8aa6e]" size={14}/> Vị trí cần tuyển <span className="text-red-400">*</span>
                        </label>
                        <MultiPositionSelector 
                            selectedPositions={selectedPositions} 
                            onChange={setSelectedPositions} 
                        />
                    </div>

                    {/* Description */}
                    <div>
                        <label className="block text-xs font-bold text-[#f0e6d2] mb-3 flex items-center gap-2 uppercase tracking-wide">
                            <FiInfo className="text-[#c8aa6e]" size={14}/> Mô tả yêu cầu
                        </label>
                        <div className="relative">
                            <textarea 
                                value={description} 
                                onChange={(e) => setDescription(e.target.value)} 
                                className="w-full bg-[#1e2328] border border-[#c8aa6e]/20 rounded-lg px-4 py-3 text-xs text-white focus:outline-none focus:border-[#c8aa6e] h-24 resize-none placeholder-slate-500 transition-colors" 
                                placeholder="Yêu cầu chi tiết (VD: Cần call team, online thường...)"
                            ></textarea>
                            <div className="absolute bottom-2 right-3 text-[9px] text-slate-500">
                                {description.trim() === "" ? "Mặc định: Tuyển thành viên" : `${description.length}/120`}
                            </div>
                        </div>
                    </div>

                </div>

                {/* Footer */}
                <div className="p-5 border-t border-[#c8aa6e]/20 bg-[#0b1426] flex justify-end gap-3">
                    <button onClick={() => setShowModal(false)} className="px-4 py-2 rounded-lg text-xs font-bold text-slate-400 hover:text-white hover:bg-white/5 transition-colors">Hủy</button>
                    <button 
                        onClick={handleSave} 
                        disabled={isSaving} 
                        className="px-5 py-2 rounded-lg text-xs font-bold text-[#0b101b] bg-[#c8aa6e] hover:bg-[#d4b978] shadow-lg shadow-[#c8aa6e]/20 transition-all flex items-center gap-2 disabled:opacity-50"
                    >
                        {isSaving ? 'Lưu...' : <><FiCheck size={14} /> Lưu & Bật</>}
                    </button>
                </div>
            </div>
        </div>
      )}
    </>
  );
}