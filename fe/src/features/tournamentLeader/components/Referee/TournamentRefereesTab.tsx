import React, { useEffect, useState } from "react";
import { FiUserPlus } from "react-icons/fi";
import { toast } from "react-toastify";
import { tournamentRefereeAPI, TournamentReferee } from "../../../../api/tournamentRefereeAPI";
import AddRefereeModal from "./AddRefereeModal";
import RefereesTable from "./RefereesTable";

interface TournamentRefereesTabProps {
    tournamentId: number;
    readOnly?: boolean;
}

const TournamentRefereesTab: React.FC<TournamentRefereesTabProps> = ({ tournamentId, readOnly = false }) => {
    const [referees, setReferees] = useState<TournamentReferee[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const loadReferees = async () => {
        try {
            setIsLoading(true);
            const response = await tournamentRefereeAPI.getTournamentReferees(tournamentId);
            if (response.code === 200 && response.data) {
                setReferees(response.data);
            }
        } catch (error: any) {
            console.error("Error loading referees:", error);
            toast.error(error.response?.data?.message || "Không thể tải danh sách trọng tài");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadReferees();
    }, [tournamentId]);

    const handleAddReferee = async (email: string) => {
        try {
            setIsSubmitting(true);
            const response = await tournamentRefereeAPI.addTournamentReferee(tournamentId, { email });
            
            if (response.code === 200) {
                toast.success("Đã thêm trọng tài và gửi email xác nhận thành công!");
                await loadReferees(); // Reload list
                setIsModalOpen(false);
                return null; // Success, no error
            } else {
                return response.message || "Có lỗi xảy ra";
            }
        } catch (error: any) {
            const errorMessage = error.response?.data?.message || error.message || "Không thể thêm trọng tài";
            return errorMessage; // Return error to modal
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="space-y-4">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-lg font-bold text-brand-text-main">
                        Danh sách Trọng tài
                    </h3>
                    <p className="text-sm text-brand-text-muted mt-1">
                        {readOnly ? 'Xem danh sách trọng tài của giải đấu' : 'Quản lý trọng tài cho giải đấu của bạn'}
                    </p>
                </div>
                {!readOnly && (
                    <button
                        onClick={() => setIsModalOpen(true)}
                        className="flex items-center gap-2 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white font-medium rounded-lg transition-colors shadow-sm">
                        <FiUserPlus className="w-5 h-5" />
                        Thêm trọng tài
                    </button>
                )}
            </div>

            {/* Stats */}
            {!isLoading && (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="bg-gradient-to-br from-brand-surface-soft to-brand-surface p-4 rounded-lg border border-brand-border shadow-sm">
                        <div className="text-sm font-medium text-brand-accent">
                            Tổng số trọng tài
                        </div>
                        <div className="text-2xl font-bold text-brand-text-main mt-1">
                            {referees.length}
                        </div>
                    </div>
                    <div className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/30 dark:to-green-800/30 p-4 rounded-lg border border-green-200 dark:border-green-700">
                        <div className="text-sm font-medium text-green-600 dark:text-green-400">
                            Đang hoạt động
                        </div>
                        <div className="text-2xl font-bold text-green-900 dark:text-green-200 mt-1">
                            {referees.filter(r => r.status === 'ACTIVE').length}
                        </div>
                    </div>
                    <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 dark:from-yellow-900/30 dark:to-yellow-800/30 p-4 rounded-lg border border-yellow-200 dark:border-yellow-700">
                        <div className="text-sm font-medium text-yellow-600 dark:text-yellow-400">
                            Chưa kích hoạt
                        </div>
                        <div className="text-2xl font-bold text-yellow-900 dark:text-yellow-200 mt-1">
                            {referees.filter(r => r.status === 'INACTIVE').length}
                        </div>
                    </div>
                    <div className="bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900/30 dark:to-red-800/30 p-4 rounded-lg border border-red-200 dark:border-red-700">
                        <div className="text-sm font-medium text-red-600 dark:text-red-400">
                            Vô hiệu hóa
                        </div>
                        <div className="text-2xl font-bold text-red-900 dark:text-red-200 mt-1">
                            {referees.filter(r => r.status === 'DISABLED').length}
                        </div>
                    </div>
                </div>
            )}

            {/* Table */}
            <div className="bg-brand-surface rounded-lg border border-brand-border shadow-theme">
                <RefereesTable 
                    referees={referees} 
                    isLoading={isLoading} 
                    tournamentId={tournamentId}
                    onRefereesChange={loadReferees}
                    readOnly={readOnly}
                />
            </div>

            {/* Add Modal */}
            {!readOnly && (
                <AddRefereeModal
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    onSubmit={handleAddReferee}
                    isSubmitting={isSubmitting}
                />
            )}
        </div>
    );
};

export default TournamentRefereesTab;
