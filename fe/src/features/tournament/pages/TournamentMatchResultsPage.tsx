import { FaChevronLeft, FaSpinner, FaTrophy } from 'react-icons/fa';
import { Link, useParams } from 'react-router-dom';
import BracketRankings from '../components/BracketRankings';
import MatchSidebar from '../components/MatchSidebar';
import PublicBracketTreeCanvas from '../components/PublicBracketTreeCanvas';
import { PublicBracketProvider, usePublicBracket } from '../contexts/PublicBracketContext';

// Inner component that uses the context
function TournamentMatchResultsContent() {
    const {
        tournamentId,
        loading,
        isBracketPublished,
        bracketTree,
        isSidebarCollapsed,
        setIsSidebarCollapsed,
        tournamentMetadata,
    } = usePublicBracket();

    // Debug logging
    console.log('TournamentMatchResultsContent render:', {
        loading,
        isBracketPublished,
        hasBracketTree: !!bracketTree,
        tournamentId,
    });

    if (loading) {
        return (
            <div
                className="min-h-screen flex items-center justify-center"
            >
                <div className="text-center">
                    <FaSpinner
                        className="text-4xl animate-spin mx-auto mb-3"
                        style={{ color: 'var(--color-brand-accent)' }}
                    />
                    <p
                        className="text-sm"
                        style={{ color: 'var(--color-brand-text-main)' }}
                    >
                        Đang tải kết quả trận đấu...
                    </p>
                </div>
            </div>
        );
    }

    // Check if bracket is published - show message if not published
    if (!loading && !isBracketPublished) {
        console.log('Showing "not published" message because isBracketPublished =', isBracketPublished);
        return (
            <div
                className="min-h-screen flex items-center justify-center px-4"
                style={{ backgroundColor: 'var(--color-brand-bg-main)' }}
            >
                <div className="text-center max-w-md">
                    <FaTrophy
                        className="text-6xl mx-auto mb-4"
                        style={{ color: 'var(--color-brand-text-muted)' }}
                    />
                    <h2
                        className="text-xl font-bold mb-2"
                        style={{ color: 'var(--color-brand-text-main)' }}
                    >
                        Nhánh đấu chưa được công bố
                    </h2>
                    <p
                        className="text-sm"
                        style={{ color: 'var(--color-brand-text-muted)' }}
                    >
                        Nhánh đấu sẽ được hiển thị sau khi được công bố bởi ban tổ chức.
                    </p>
                    {tournamentId && (
                        <Link
                            to={`/tournaments/${tournamentId}`}
                            className="inline-block mt-4 px-4 py-2 rounded-lg transition-colors"
                            style={{
                                backgroundColor: 'var(--button-primary-bg)',
                                color: 'var(--button-primary-text)',
                                borderRadius: 'var(--radius-theme)',
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.backgroundColor = 'var(--button-primary-hover)';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.backgroundColor = 'var(--button-primary-bg)';
                            }}
                        >
                            Quay lại trang giải đấu
                        </Link>
                    )}
                </div>
            </div>
        );
    }


    return (
        <div className="w-full">
            <div className="w-full max-w-full">
                {/* Header */}
                <div className="mb-6">
                    {/* Tournament Info */}
                    {tournamentMetadata && (
                        <div className="mb-4">
                            {/* Tournament Name with Status */}
                            <div className="flex items-center gap-3 mb-2 flex-wrap">
                                {tournamentId ? (
                                    <Link
                                        to={`/tournaments/${tournamentId}`}
                                        className="text-3xl font-bold transition-colors hover:opacity-80"
                                        style={{ color: 'var(--color-brand-text-main)' }}
                                    >
                                        {tournamentMetadata.tournamentName}
                                    </Link>
                                ) : (
                                    <h1
                                        className="text-3xl font-bold"
                                        style={{ color: 'var(--color-brand-text-main)' }}
                                    >
                                        {tournamentMetadata.tournamentName}
                                    </h1>
                                )}

                                {/* Status Badge */}
                                <span
                                    className="px-3 py-1 rounded-full text-sm font-bold uppercase"
                                    style={{
                                        backgroundColor: tournamentMetadata.tournamentStatus === 'FINISHED'
                                            ? 'var(--color-brand-text-muted)'
                                            : tournamentMetadata.tournamentStatus === 'ONGOING'
                                                ? 'var(--color-brand-accent)'
                                                : 'var(--color-brand-border-subtle)',
                                        color: tournamentMetadata.tournamentStatus === 'FINISHED'
                                            ? 'var(--color-brand-bg-main)'
                                            : 'var(--color-brand-text-main)',
                                    }}
                                >
                                    {tournamentMetadata.tournamentStatus === 'FINISHED' && 'Đã kết thúc'}
                                    {tournamentMetadata.tournamentStatus === 'ONGOING' && 'Đang thi đấu'}
                                    {tournamentMetadata.tournamentStatus === 'UPCOMING' && 'Sắp mở đăng ký'}
                                    {tournamentMetadata.tournamentStatus === 'REGISTRATION_OPEN' && 'Đang mở đăng ký'}
                                    {tournamentMetadata.tournamentStatus === 'REGISTRATION_CLOSE' && 'Đã đóng đăng ký'}
                                    {!['FINISHED', 'ONGOING', 'UPCOMING', 'REGISTRATION_OPEN', 'REGISTRATION_CLOSE'].includes(tournamentMetadata.tournamentStatus) && tournamentMetadata.tournamentStatus}
                                </span>
                            </div>

                            {/* Dates */}
                            {tournamentMetadata.registrationOpenDate && tournamentMetadata.endDate && (
                                <p
                                    className="text-sm"
                                    style={{ color: 'var(--color-brand-text-muted)' }}
                                >
                                    {new Date(tournamentMetadata.registrationOpenDate).toLocaleDateString('vi-VN', {
                                        day: 'numeric',
                                        month: 'long',
                                        year: 'numeric'
                                    })} - {new Date(tournamentMetadata.endDate).toLocaleDateString('vi-VN', {
                                        day: 'numeric',
                                        month: 'long',
                                        year: 'numeric'
                                    })}
                                </p>
                            )}
                        </div>
                    )}

                    {/* Page Title */}
                    <h2
                        className="text-xl font-bold mb-1"
                        style={{ color: 'var(--color-brand-text-main)' }}
                    >
                        Kết quả và lịch sử trận đấu
                    </h2>
                    <p
                        className="text-xs"
                        style={{ color: 'var(--color-brand-text-muted)' }}
                    >
                        Xem nhánh đấu và theo dõi kết quả real-time
                    </p>
                </div>

                {/* Main Content: Rankings + Canvas + Sidebar */}
                <div className="flex flex-col lg:flex-row gap-4 relative" style={{ height: 'calc(100vh - 280px)', minHeight: '600px', maxHeight: '800px' }}>
                    {/* Rankings Sidebar - Show when tournament is finished */}
                    {tournamentMetadata?.tournamentStatus === 'FINISHED' && (
                        <div className="w-full lg:w-64 flex-shrink-0 h-full lg:h-auto lg:max-h-full">
                            <BracketRankings />
                        </div>
                    )}

                    {/* Bracket Canvas */}
                    <div
                        className={`min-w-0 backdrop-blur-xl border rounded-lg overflow-hidden shadow-xl transition-all duration-300 ${isSidebarCollapsed ? 'w-full' : 'flex-1'
                            }`}
                        style={{
                            backgroundColor: 'var(--color-brand-surface)',
                            borderColor: 'var(--color-brand-border-subtle)',
                            borderRadius: 'var(--radius-theme)',
                            borderWidth: 'var(--border-width-theme)',
                        }}
                    >
                        <div className="h-full w-full">
                            <PublicBracketTreeCanvas />
                        </div>
                    </div>

                    {/* Match Sidebar */}
                    {!isSidebarCollapsed ? (
                        <div className="w-full lg:w-80 flex-shrink-0 h-full lg:h-auto lg:max-h-full">
                            <MatchSidebar />
                        </div>
                    ) : (
                        <button
                            onClick={() => setIsSidebarCollapsed(false)}
                            className="hidden lg:flex fixed right-4 top-1/2 -translate-y-1/2 z-40 p-3 rounded-l-theme border-theme border-r-0 bg-brand-surface/90 backdrop-blur-xl shadow-theme-md transition-all hover:bg-brand-surface-soft items-center justify-center"
                            style={{ borderColor: 'var(--color-brand-border-subtle)' }}
                        >
                            <FaChevronLeft className="w-4 h-4 text-brand-text-main" />
                        </button>
                    )}
                </div>

                {/* Badge Legend */}
                <div
                    className="mt-6 p-4 rounded-theme border-theme"
                    style={{
                        backgroundColor: 'var(--color-brand-surface-soft)',
                        borderColor: 'var(--color-brand-border-subtle)',
                        borderRadius: 'var(--radius-theme)',
                        borderWidth: 'var(--border-width-theme)',
                    }}
                >
                    <h3
                        className="text-sm font-bold mb-3"
                        style={{ color: 'var(--color-brand-text-main)' }}
                    >
                        Chú thích (Legend)
                    </h3>
                    <div className="flex flex-wrap gap-4 items-center">
                        {/* DF Badge */}
                        <div className="flex items-center gap-2">
                            <span className="text-[8px] px-1.5 py-0.5 rounded-theme font-bold uppercase border bg-warning-500 border-warning-600 text-white">
                                DF
                            </span>
                            <span className="text-xs text-brand-text-main">
                                <span className="font-semibold">Double Forfeit</span>
                                <span className="mx-1 text-brand-text-muted">•</span>
                                <span className="text-brand-text-muted">Bỏ cuộc kép</span>
                            </span>
                        </div>

                        {/* KO Badge */}
                        <div className="flex items-center gap-2">
                            <span className="text-[8px] px-1.5 py-0.5 rounded-theme font-bold uppercase border bg-error-500 border-error-600 text-white">
                                KO
                            </span>
                            <span className="text-xs text-brand-text-main">
                                <span className="font-semibold">Knockout</span>
                                <span className="mx-1 text-brand-text-muted">•</span>
                                <span className="text-brand-text-muted">Loại trực tiếp</span>
                            </span>
                        </div>

                        {/* BYE Badge */}
                        <div className="flex items-center gap-2">
                            <span className="text-[8px] px-1.5 py-0.5 rounded-theme font-bold uppercase border bg-brand-accent-soft border-brand-accent text-brand-accent">
                                BYE
                            </span>
                            <span className="text-xs text-brand-text-main">
                                <span className="font-semibold">Bye</span>
                                <span className="mx-1 text-brand-text-muted">•</span>
                                <span className="text-brand-text-muted">Miễn đấu</span>
                            </span>
                        </div>
                    </div>
                </div>

                {/* Info Footer */}
                <div
                    className="mt-4 text-center text-xs"
                    style={{ color: 'var(--color-brand-text-muted)' }}
                >
                    <p>Dữ liệu được cập nhật real-time • Nhấn vào match node hoặc trong sidebar để xem chi tiết</p>
                </div>
            </div>
        </div>
    );
}

// Main component with Provider
export default function TournamentMatchResultsPage() {
    const { tournamentId } = useParams<{ tournamentId: string }>();

    // Debug logging
    console.log('TournamentMatchResultsPage - tournamentId from useParams:', tournamentId);

    return (
        <PublicBracketProvider tournamentId={tournamentId ?? undefined}>
            <TournamentMatchResultsContent />
        </PublicBracketProvider>
    );
}
