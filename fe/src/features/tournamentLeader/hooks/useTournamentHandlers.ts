import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

interface Tournament {
    id: number;
    title: string;
    status: string;
    createdByUserId?: number;
}

interface UseTournamentHandlersProps {
    allTournaments: Tournament[];
    user: any;
    openDeleteConfirm: (data: { id: number; title: string }) => void;
    setSplitViewMode: (mode: 'detail' | 'edit' | 'clone' | 'category' | null) => void;
    setSelectedTournament: (tournament: any) => void;
    refetchTournaments: () => void;
    setSelectedCategory: (category: string | null) => void;
}

export const useTournamentHandlers = ({
    allTournaments,
    user,
    openDeleteConfirm,
    setSplitViewMode,
    setSelectedTournament,
    refetchTournaments,
    setSelectedCategory
}: UseTournamentHandlersProps) => {
    const navigate = useNavigate();

    const canModifyTournament = (tournament: Tournament) => {
        if (!user?.id) return false;
        // Admin can modify any tournament
        if (user?.role === "ADMIN") return true;
        return tournament.createdByUserId === Number(user.id);
    };

    const handleDeleteClick = (id: number) => {
        const tournament = allTournaments.find(t => t.id === id);
        if (!tournament) {
            toast.error("Không tìm thấy giải đấu!");
            return;
        }

        if (!canModifyTournament(tournament)) {
            toast.error("Bạn không có quyền xóa giải đấu này!");
            return;
        }

        openDeleteConfirm({ id, title: tournament.title });
    };

    const handleClone = (tournament: any) => {
        setSelectedTournament(tournament);
        setSplitViewMode('clone');
        navigate(`/tournament/${tournament.id}/clone`);
    };

    const handleViewDetail = (tournament: any) => {
        navigate(`/tournament/${tournament.id}/detail`);
    };

    const handleViewDetailById = (tournamentId: number) => {
        const tournament = allTournaments.find(t => t.id === tournamentId);
        if (tournament) {
            handleViewDetail(tournament);
        }
    };

    const handleEdit = (tournament: any) => {
        if (!canModifyTournament(tournament)) {
            toast.error("Bạn không có quyền chỉnh sửa giải đấu này!");
            return;
        }
        navigate(`/tournament/${tournament.id}/edit`);
    };

    const closeSplitView = () => {
        navigate('/tournament');
        setSplitViewMode(null);
        setSelectedTournament(null);
        setSelectedCategory(null);
        refetchTournaments();
    };

    return {
        canModifyTournament,
        handleDeleteClick,
        handleClone,
        handleViewDetail,
        handleViewDetailById,
        handleEdit,
        closeSplitView
    };
};
