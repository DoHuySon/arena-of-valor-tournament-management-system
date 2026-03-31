import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router";
import PageMeta from "../../../components/common/PageMeta";

interface Tournament {
    id: number;
    name: string;
    banner: string;
    status: string;
    registrationOpenDate: string;
}

const SearchResults = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const query = searchParams.get("q") || "";
    const [tournaments, setTournaments] = useState<Tournament[]>([]);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        const fetchSearchResults = async () => {
            if (!query.trim()) return;
            
            setIsLoading(true);
            try {
                // TODO: Replace with actual API call
                // const response = await axios.get(`/api/tournaments/search?q=${query}`);
                // setTournaments(response.data);
                
                // Mock data for now
                setTournaments([]);
            } catch (error) {
                console.error("Error fetching search results:", error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchSearchResults();
    }, [query]);

    return (
        <>
            <PageMeta
                title={`Kết quả tìm kiếm: ${query} - Arenium`}
                description={`Tìm kiếm giải đấu, đội và người chơi với từ khóa: ${query}`}
            />
            <div className="min-h-screen py-8 px-4">
                <div className="max-w-6xl mx-auto">
                    <h1 className="text-3xl font-bold text-white mb-2">
                        Kết quả tìm kiếm
                    </h1>
                    <p className="text-white/70 mb-8">
                        Tìm thấy cho từ khóa: <span className="text-purple-400 font-semibold">"{query}"</span>
                    </p>

                    {isLoading ? (
                        <div className="flex items-center justify-center py-20">
                            <div className="w-12 h-12 animate-spin rounded-full border-4 border-white/20 border-t-purple-500"></div>
                        </div>
                    ) : tournaments.length === 0 ? (
                        <div className="text-center py-20">
                            <svg
                                className="w-20 h-20 mx-auto mb-4 text-white/20"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                                />
                            </svg>
                            <h2 className="text-xl font-semibold text-white/80 mb-2">
                                Không tìm thấy kết quả
                            </h2>
                            <p className="text-white/60 mb-6">
                                Thử tìm kiếm với từ khóa khác hoặc khám phá các giải đấu đang thi đấu
                            </p>
                            <button
                                onClick={() => navigate("/homepage")}
                                className="px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold transition-colors"
                            >
                                Về trang chủ
                            </button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {tournaments.map((tournament) => (
                                <div
                                    key={tournament.id}
                                    onClick={() => navigate(`/tournament/${tournament.id}`)}
                                    className="bg-white/5 rounded-lg overflow-hidden hover:ring-2 hover:ring-purple-500 transition-all cursor-pointer"
                                >
                                    <img
                                        src={tournament.banner}
                                        alt={tournament.name}
                                        className="w-full h-48 object-cover"
                                    />
                                    <div className="p-4">
                                        <h3 className="text-lg font-semibold text-white mb-2">
                                            {tournament.name}
                                        </h3>
                                        <p className="text-white/60 text-sm">
                                            {new Date(tournament.registrationOpenDate).toLocaleDateString("vi-VN")}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </>
    );
};

export default SearchResults;
