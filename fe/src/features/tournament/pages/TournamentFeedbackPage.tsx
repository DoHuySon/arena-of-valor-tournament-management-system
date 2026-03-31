import { useEffect, useState } from "react";
import { FaSpinner, FaTrophy } from "react-icons/fa";
import { FiMessageSquare, FiSend, FiStar } from "react-icons/fi";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import feedbackService from "../services/feedbackService";
import tournamentService from "../../common/services/tournamentService";
import matchResultService, { MatchResult } from "../services/matchResultService";
import { Tournament } from "../../tournamentLeader/types";

// Helper function to calculate team's achievement based on match results
const getTeamAchievement = (teamName: string, matches: MatchResult[]): string => {
    // Find matches where this team participated
    const teamMatches = matches.filter(m =>
        m.teamA?.teamName === teamName || m.teamB?.teamName === teamName
    );

    if (teamMatches.length === 0) return "Đã tham gia";

    // Find the final match (round 1)
    const finalMatch = teamMatches.find(m => m.roundNumber === 1 && m.status === "finished");
    if (finalMatch) {
        const isTeamA = finalMatch.teamA?.teamName === teamName;
        const teamRegId = isTeamA ? finalMatch.teamA?.registrationId : finalMatch.teamB?.registrationId;
        if (finalMatch.winnerId === teamRegId) {
            return "🏆 Vô địch";
        } else {
            return "🥈 Á quân";
        }
    }

    // Check if in final but not finished
    const inFinal = teamMatches.some(m => m.roundNumber === 1);
    if (inFinal) return "Chung kết";

    // Check third place match
    const thirdPlaceMatch = teamMatches.find(m => m.isThirdPlace && m.status === "finished");
    if (thirdPlaceMatch) {
        const isTeamA = thirdPlaceMatch.teamA?.teamName === teamName;
        const teamRegId = isTeamA ? thirdPlaceMatch.teamA?.registrationId : thirdPlaceMatch.teamB?.registrationId;
        if (thirdPlaceMatch.winnerId === teamRegId) {
            return "🥉 Hạng 3";
        } else {
            return "Hạng 4";
        }
    }

    // Find lowest round (closest to final)
    const lowestRound = Math.min(...teamMatches.map(m => m.roundNumber || 999));

    if (lowestRound === 2) return "Top 4 (Bán kết)";
    if (lowestRound === 3) return "Top 8 (Tứ kết)";
    if (lowestRound === 4) return "Top 16";
    if (lowestRound === 5) return "Top 32";

    return `Vòng ${lowestRound}`;
};

export default function TournamentFeedbackPage() {
    const { tournamentId } = useParams<{ tournamentId: string }>();
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();

    const [tournament, setTournament] = useState<Tournament | null>(null);
    const [matches, setMatches] = useState<MatchResult[]>([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [hasSubmitted, setHasSubmitted] = useState(false);
    const [existingFeedback, setExistingFeedback] = useState<any>(null);

    // User's team info
    const [userTeamName, setUserTeamName] = useState<string>("");
    const [userAchievement, setUserAchievement] = useState<string>("");

    // Form state
    const [teamName, setTeamName] = useState("");
    const [playerName, setPlayerName] = useState("");
    const [overallRating, setOverallRating] = useState(0);
    const [organizationRating, setOrganizationRating] = useState(0);
    const [systemRating, setSystemRating] = useState(0);
    const [prizeRating, setPrizeRating] = useState(0);
    const [experienceRating, setExperienceRating] = useState(0);
    const [comments, setComments] = useState("");

    // Token from URL (if accessed via email link)
    const feedbackToken = searchParams.get("token");

    useEffect(() => {
        const fetchData = async () => {
            if (!tournamentId) return;

            setLoading(true);
            try {
                // Fetch tournament details
                const tournamentResponse = await tournamentService.getTournamentById(Number(tournamentId));
                setTournament(tournamentResponse.data?.data || null);

                // Fetch matches
                const matchesData = await matchResultService.getTournamentMatches(Number(tournamentId));
                setMatches(matchesData);

                // Check if user already submitted feedback
                const submitted = await feedbackService.checkSubmitted(Number(tournamentId));
                setHasSubmitted(submitted);

                // Try to get feedback info (from token or my-feedback API)
                let feedback = null;

                // If we have a token from email link, use it
                if (feedbackToken) {
                    try {
                        feedback = await feedbackService.getFeedbackByToken(feedbackToken);
                    } catch (tokenError) {
                        console.log("Token feedback not found, trying my-feedback API");
                    }
                }

                // Fall back to my-feedback API
                if (!feedback) {
                    try {
                        feedback = await feedbackService.getMyFeedback(Number(tournamentId));
                    } catch (myFeedbackError) {
                        console.log("No feedback found for user");
                    }
                }

                if (feedback) {
                    setExistingFeedback(feedback);

                    // Auto-fill form fields
                    if (feedback.teamName) {
                        setTeamName(feedback.teamName);
                        setUserTeamName(feedback.teamName);

                        // Calculate achievement based on match results
                        const achievement = getTeamAchievement(feedback.teamName, matchesData);
                        setUserAchievement(achievement);
                    }
                    if (feedback.playerName) {
                        setPlayerName(feedback.playerName);
                    }
                }
            } catch (error: any) {
                console.error("Failed to fetch data:", error);
                toast.error(error.response?.data?.message || "Không thể tải dữ liệu");
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [tournamentId, feedbackToken]);

    // Update user achievement when matches or existing feedback change
    useEffect(() => {
        if (!existingFeedback?.teamName) return;
        if (matches && matches.length > 0) {
            const achievement = getTeamAchievement(existingFeedback.teamName, matches);
            setUserAchievement(achievement);
        }
    }, [matches, existingFeedback]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!overallRating) {
            toast.error("Vui lòng chọn đánh giá tổng thể trước khi gửi!");
            return;
        }

        if (!organizationRating || !systemRating || !prizeRating || !experienceRating) {
            toast.error("Vui lòng đánh giá đầy đủ tất cả các khía cạnh!");
            return;
        }

        setSubmitting(true);
        try {
            await feedbackService.submitFeedback({
                tournamentId: Number(tournamentId),
                teamName,
                playerName,
                overallRating,
                organizationRating,
                systemRating,
                prizeRating,
                experienceRating,
                comments,
                feedbackToken: feedbackToken || undefined,
            });

            toast.success("Cảm ơn bạn đã gửi đánh giá! Phản hồi của bạn đã được ghi nhận. Chúng tôi sẽ xem xét kỹ lưỡng để cải thiện chất lượng các giải đấu tiếp theo. Hẹn gặp lại bạn ở mùa giải sau!");

            // Reload to show submitted feedback
            setTimeout(() => {
                window.location.reload();
            }, 2000);
        } catch (error: any) {
            console.error("Failed to submit feedback:", error);
            toast.error(error.response?.data?.message || "Không thể gửi phản hồi. Vui lòng thử lại!");
        } finally {
            setSubmitting(false);
        }
    };

    // --- UI HELPER COMPONENTS: Component hiển thị ngôi sao ---
    const StarRating = ({ value, onChange, size = "md" }: { value: number, onChange?: (val: number) => void, size?: "sm" | "md" }) => {
        return (
            <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                    <button
                        key={star}
                        type="button"
                        disabled={!onChange}
                        onClick={() => onChange && onChange(star)}
                        className={`transition-all duration-200 ${
                            onChange ? "hover:scale-110 cursor-pointer" : "cursor-default"
                        } ${
                            value >= star
                            ? "text-yellow-400 drop-shadow-[0_0_8px_rgba(250,204,21,0.5)]"
                            : "text-slate-700"
                        }`}
                    >
                        <FiStar
                            className={`${value >= star ? "fill-yellow-400" : ""} ${size === "md" ? "w-8 h-8" : "w-5 h-5"}`}
                        />
                    </button>
                ))}
            </div>
        );
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-950">
                <div className="text-center">
                    <FaSpinner className="text-6xl text-brand-500 animate-spin mx-auto mb-4" />
                    <p className="text-white text-lg">Đang tải...</p>
                </div>
            </div>
        );
    }

    if (!tournament) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-950">
                <div className="text-center">
                    <p className="text-red-400 text-lg">Không tìm thấy giải đấu</p>
                </div>
            </div>
        );
    }

    // If already submitted, show existing feedback
    if (hasSubmitted && existingFeedback) {
        return (
            <div className="min-h-screen bg-slate-950 px-4 py-12">
                <div className="max-w-4xl mx-auto">
                    <div className="text-center mb-8">
                        <div className="inline-flex items-center justify-center gap-2 mb-6">
                            <div className="w-12 h-12 bg-gradient-to-br from-purple-600 to-violet-700 text-white flex items-center justify-center text-lg font-semibold tracking-tight rounded-lg shadow-lg">
                                AoV
                            </div>
                        </div>
                        <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight text-white mb-3">
                            Cảm ơn bạn đã đánh giá!
                        </h1>
                        <p className="text-lg text-slate-400">
                            Đây là phản hồi bạn đã gửi trước đó
                        </p>
                    </div>

                    <div className="bg-slate-900/50 border border-purple-500/20 rounded-xl p-6 sm:p-8 mb-8">
                        <h3 className="text-xl font-semibold text-white mb-4">Đánh giá của bạn</h3>
                        <div className="space-y-3">
                            <div className="flex justify-between items-center">
                                <span className="text-slate-300">Tổng thể:</span>
                                <span className="text-purple-400 font-semibold">{existingFeedback.overallRating}/5</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-slate-300">Tổ chức & vận hành:</span>
                                <span className="text-purple-400 font-semibold">{existingFeedback.organizationRating}/5</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-slate-300">Hệ thống & website:</span>
                                <span className="text-purple-400 font-semibold">{existingFeedback.systemRating}/5</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-slate-300">Giải thưởng:</span>
                                <span className="text-purple-400 font-semibold">{existingFeedback.prizeRating}/5</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-slate-300">Trải nghiệm thi đấu:</span>
                                <span className="text-purple-400 font-semibold">{existingFeedback.experienceRating}/5</span>
                            </div>
                        </div>
                        {existingFeedback.comments && (
                            <div className="mt-6 pt-6 border-t border-slate-700">
                                <p className="text-sm text-slate-400 mb-2">Ý kiến của bạn:</p>
                                <p className="text-slate-300">{existingFeedback.comments}</p>
                            </div>
                        )}
                    </div>

                    <div className="text-center">
                        <button
                            onClick={() => navigate(`/tournaments/${tournamentId}/results`)}
                            className="px-6 py-3 bg-purple-600 text-white text-sm font-semibold rounded-lg hover:bg-purple-700 transition-colors"
                        >
                            Xem kết quả giải đấu
                        </button>
                    </div>
                </div>
            </div>
        );
    }

   return (
        <div className="min-h-screen bg-[#0f0e17] text-slate-200 relative overflow-hidden selection:bg-purple-500/30">
            {/* --- BACKGROUND EFFECTS (Hiệu ứng nền) --- */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
                <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-purple-600/20 rounded-full blur-[120px]" />
                <div className="absolute top-[20%] right-[-5%] w-[400px] h-[400px] bg-blue-600/10 rounded-full blur-[100px]" />
                <div className="absolute bottom-[-10%] left-[20%] w-[600px] h-[600px] bg-indigo-900/20 rounded-full blur-[120px]" />
                <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-overlay"></div>
                <div className="absolute inset-0 bg-grid-white/[0.02] bg-[size:30px_30px]"></div>
            </div>

            <div className="relative z-10 max-w-5xl mx-auto px-4 py-16 sm:px-6">

                {/* --- HEADER (Tiêu đề) --- */}
                <div className="text-center mb-16 relative">
                    <div className="inline-block relative group cursor-default">
                        <div className="absolute -inset-1 bg-gradient-to-r from-purple-600 to-pink-600 rounded-full blur opacity-25 group-hover:opacity-50 transition duration-1000"></div>
                        <div className="relative w-20 h-20 mx-auto bg-slate-900 border border-white/10 rounded-2xl shadow-2xl flex items-center justify-center transform group-hover:scale-105 transition duration-500">
                             <div className="text-3xl font-bold bg-gradient-to-br from-purple-400 to-indigo-400 bg-clip-text text-transparent">AoV</div>
                        </div>
                    </div>
                    <h1 className="mt-6 text-4xl sm:text-5xl md:text-6xl font-black tracking-tight text-white drop-shadow-lg">
                        <span className="bg-clip-text text-transparent bg-gradient-to-r from-white via-purple-100 to-slate-400">
                            TỔNG KẾT GIẢI ĐẤU
                        </span>
                    </h1>
                    <div className="mt-4 flex items-center justify-center gap-2">
                        <div className="h-px w-12 bg-gradient-to-r from-transparent to-purple-500/50"></div>
                        <p className="text-lg sm:text-xl text-purple-200/80 font-medium uppercase tracking-widest">
                            {tournament.title}
                        </p>
                        <div className="h-px w-12 bg-gradient-to-l from-transparent to-purple-500/50"></div>
                    </div>
                </div>

                {/* Bắt đầu Grid Layout */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    {/* --- LEFT COLUMN: KẾT QUẢ CỦA BẠN --- */}
                    {userTeamName && (
                        <div className="lg:col-span-5 space-y-6">
                             {/* Thẻ Kết quả đội */}
                            <div className="bg-gradient-to-b from-brand-surface to-brand-bg backdrop-blur-xl border border-brand-accent/30 rounded-2xl p-6 shadow-xl relative overflow-hidden group">
                                <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                                    <FaTrophy className="text-8xl text-brand-accent rotate-12" />
                                </div>
                                <div className="relative">
                                    <div className="flex items-center gap-3 mb-4">
                                        <div className="p-2 bg-brand-accent/20 rounded-lg">
                                            <FaTrophy className="text-brand-accent text-xl" />
                                        </div>
                                        <h3 className="text-brand-accent font-bold tracking-wider text-sm uppercase">Kết quả của bạn</h3>
                                    </div>
                                    <h2 className="text-3xl font-bold text-brand-text-main mb-2">{userTeamName}</h2>
                                    <p className="text-brand-text-muted text-sm">
                                        {userAchievement || "Đã tham gia giải đấu"}
                                    </p>
                                </div>
                            </div>

                            {/* Lời cảm ơn */}
                            <div className="bg-brand-accent/10 border border-brand-accent/20 rounded-xl p-6 relative overflow-hidden">
                                <div className="absolute -left-4 -bottom-4 w-24 h-24 bg-brand-accent/20 rounded-full blur-2xl"></div>
                                <h3 className="text-brand-text-main font-semibold flex items-center gap-2 mb-2">
                                    Cảm ơn bạn!
                                </h3>
                                <p className="text-sm text-brand-text-muted leading-relaxed">
                                    Cảm ơn bạn đã tham gia giải đấu. Phản hồi của bạn sẽ giúp chúng tôi cải thiện chất lượng các giải đấu tiếp theo.
                                </p>
                            </div>
                        </div>
                    )}
                    {/* --- RIGHT COLUMN: FORM ĐÁNH GIÁ --- */}
                    <div className={`${userTeamName ? 'lg:col-span-7' : 'lg:col-span-8 lg:col-start-3'}`}>
                        {hasSubmitted && existingFeedback ? (
                            // TRẠNG THÁI: ĐÃ GỬI
                            <div className="bg-slate-900/60 backdrop-blur-xl border border-white/10 rounded-2xl p-8 sm:p-10 text-center shadow-2xl">
                                <div className="w-20 h-20 bg-green-500/10 rounded-full flex items-center justify-center mx-auto mb-6 ring-1 ring-green-500/30">
                                    <FiSend className="w-8 h-8 text-green-400 ml-1" />
                                </div>
                                <h2 className="text-2xl font-bold text-white mb-2">Đã Gửi Phản Hồi</h2>
                                <p className="text-slate-400 mb-8">Cảm ơn bạn đã dành thời gian đóng góp ý kiến.</p>

                                <div className="bg-black/20 rounded-xl p-6 text-left space-y-4 mb-8">
                                    <div className="flex justify-between items-center pb-4 border-b border-white/5">
                                        <span className="text-slate-400">Đánh giá chung</span>
                                        <StarRating value={existingFeedback.overallRating} size="sm" />
                                    </div>
                                    <div className="grid grid-cols-2 gap-4 text-sm">
                                        <div>
                                            <span className="block text-slate-500 text-xs mb-1">Tổ chức</span>
                                            <span className="text-purple-300 font-medium">{existingFeedback.organizationRating}/5</span>
                                        </div>
                                        <div>
                                            <span className="block text-slate-500 text-xs mb-1">Hệ thống</span>
                                            <span className="text-purple-300 font-medium">{existingFeedback.systemRating}/5</span>
                                        </div>
                                    </div>
                                    {existingFeedback.comments && (
                                        <div className="pt-4 border-t border-white/5">
                                            <span className="block text-slate-500 text-xs mb-2">Ghi chú của bạn</span>
                                            <p className="text-slate-300 italic">"{existingFeedback.comments}"</p>
                                        </div>
                                    )}
                                </div>
                                <button
                                    onClick={() => navigate(`/tournament/${tournamentId}/results`)}
                                    className="w-full py-3 bg-white/5 hover:bg-white/10 text-white font-semibold rounded-xl border border-white/10 transition-all"
                                >
                                    Xem chi tiết bảng đấu
                                </button>
                            </div>
                        ) : (
                            // TRẠNG THÁI: FORM NHẬP LIỆU
                            <div className="bg-slate-900/60 backdrop-blur-xl border border-white/10 rounded-2xl p-6 sm:p-8 shadow-2xl">
                                <div className="flex items-center gap-3 mb-8 pb-6 border-b border-white/5">
                                    <div className="p-3 bg-purple-500/20 rounded-xl">
                                        <FiMessageSquare className="w-6 h-6 text-purple-400" />
                                    </div>
                                    <div>
                                        <h2 className="text-xl font-bold text-white">Phiếu Đánh Giá</h2>
                                        <p className="text-sm text-slate-400">Giúp chúng tôi cải thiện mùa giải sau</p>
                                    </div>
                                </div>

                                <form onSubmit={handleSubmit} className="space-y-8">
                                    {/* Nhập Tên */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                        <div className="space-y-2">
                                            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider ml-1">Tên Đội</label>
                                            <input
                                                type="text"
                                                value={teamName}
                                                onChange={(e) => setTeamName(e.target.value)}
                                                placeholder="VD: Flash Wolves"
                                                className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-slate-600 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all"
                                                required
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider ml-1">Tên Bạn</label>
                                            <input
                                                type="text"
                                                value={playerName}
                                                onChange={(e) => setPlayerName(e.target.value)}
                                                placeholder="VD: Stark"
                                                className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-slate-600 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all"
                                                required
                                            />
                                        </div>
                                    </div>

                                    {/* Đánh giá tổng quan (Ngôi sao to) */}
                                    <div className="text-center py-6 bg-purple-900/10 border border-purple-500/10 rounded-xl">
                                        <label className="block text-sm font-medium text-purple-200 mb-3">Đánh giá tổng quan giải đấu</label>
                                        <div className="flex justify-center">
                                            <StarRating value={overallRating} onChange={setOverallRating} size="md" />
                                        </div>
                                    </div>

                                    {/* Đánh giá chi tiết (Ngôi sao nhỏ) */}
                                    <div className="space-y-5">
                                        <label className="block text-sm font-semibold text-white border-l-4 border-purple-500 pl-3">Chi tiết trải nghiệm</label>
                                        <div className="grid gap-4 sm:grid-cols-2">
                                            {[
                                                { label: "Công tác tổ chức", val: organizationRating, set: setOrganizationRating },
                                                { label: "Hệ thống / Website", val: systemRating, set: setSystemRating },
                                                { label: "Cơ cấu giải thưởng", val: prizeRating, set: setPrizeRating },
                                                { label: "Trải nghiệm thi đấu", val: experienceRating, set: setExperienceRating },
                                            ].map((item, idx) => (
                                                <div key={idx} className="bg-white/[0.03] p-4 rounded-xl flex justify-between items-center">
                                                    <span className="text-sm text-slate-300">{item.label}</span>
                                                    <StarRating value={item.val} onChange={item.set} size="sm" />
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Comments */}
                                    <div className="space-y-2">
                                        <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider ml-1">Đóng góp ý kiến</label>
                                        <textarea
                                            rows={4}
                                            value={comments}
                                            onChange={(e) => setComments(e.target.value)}
                                            placeholder="Bạn có gặp lỗi gì không? Ban tổ chức cần cải thiện điều gì?..."
                                            className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-slate-600 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all resize-none"
                                        />
                                    </div>

                                    {/* Submit Button */}
                                    <button
                                        type="submit"
                                        disabled={submitting}
                                        className="w-full py-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold rounded-xl shadow-lg shadow-purple-900/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:-translate-y-0.5 flex items-center justify-center gap-2"
                                    >
                                        {submitting ? (
                                            <>
                                                <FaSpinner className="animate-spin" /> Đang gửi...
                                            </>
                                        ) : (
                                            <>
                                                Gửi Đánh Giá <FiSend />
                                            </>
                                        )}
                                    </button>
                                </form>
                            </div>
                        )}
                    </div>
</div> {/* Đóng Grid Layout */}

                {/* Footer simple */}
                <div className="mt-16 text-center text-slate-500 text-sm">
                    <p>&copy; 2024 AoV Tournament System. All rights reserved.</p>
                </div>
            </div> {/* Đóng Container */}
        </div> // Đóng Wrapper chính
    );
}
