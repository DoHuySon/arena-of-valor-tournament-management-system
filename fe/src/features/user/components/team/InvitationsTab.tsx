import { BsCheck} from "react-icons/bs";

interface InvitationsTabProps {
  invitations: any[];
  tournamentInvitations: any[];
  onAcceptInvite: (inviteId: number) => void;
  onDeclineInvite: (inviteId: number) => void;
  onAcceptTournamentInvite: (inviteId: number) => void;
  onDeclineTournamentInvite: (inviteId: number) => void;
}

export default function InvitationsTab({
  invitations,
  onAcceptInvite,
  onDeclineInvite,
}: InvitationsTabProps) {
  // Tạm thời chỉ hiện team invitations
  const hasInvites = invitations.length > 0; // || tournamentInvitations.length > 0;

  // Helper function to check if invitation is expired
  const isExpired = (invite: any) => {
    if (!invite.expiresAt) return false;
    return new Date(invite.expiresAt) < new Date();
  };

  if (!hasInvites) {
    return (
      <div className="text-center py-12">
        <h3 className="text-brand-text-main font-bold text-lg mb-2">Không có lời mời nào</h3>
        <p className="text-brand-text-muted">Hiện tại bạn không có lời mời tham gia đội nào.</p>
      </div>
    );
  }

  return (
    <div className="animate-fadeIn space-y-8">

      {/* Team Invitations */}
      {invitations.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-6">
            <h3 className="text-lg font-bold text-brand-text-main">Lời mời vào đội ({invitations.length})</h3>
            <div className="h-px bg-theme flex-1 ml-4"></div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {invitations.map((invite) => (
              <div
                key={invite.id}
                className="border border-brand-accent/30 rounded-theme p-5 relative overflow-hidden group hover:border-brand-accent/60 transition-colors shadow-theme-md flex flex-col h-full bg-brand-surface-soft"
              >
                <div className="absolute top-0 left-0 w-1 h-full bg-brand-accent"></div>

                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <img
                      src={invite.teamLogo || `https://ui-avatars.com/api/?name=${encodeURIComponent(invite.teamName || 'Team')}&background=7C3AED&color=fff&rounded=true`}
                      className="w-12 h-12 rounded-xl border border-theme"
                      alt={invite.teamName}
                    />
                    <div>
                      <h4 className="font-header text-lg text-brand-text-main leading-none">{invite.teamName || 'Unknown Team'}</h4>
                      <span className="text-brand-accent text-xs font-bold">
                        [{invite.teamShortName || invite.teamName?.substring(0, 3).toUpperCase() || '???'}]
                      </span>

                    </div>
                  </div>
                  <div className="text-[10px] text-brand-text-muted font-mono">
                    {invite.createdAt ? new Date(invite.createdAt).toLocaleDateString() : ''}
                  </div>
                </div>

                <div className="bg-brand-surface rounded-theme p-3 mb-4 flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] uppercase text-brand-text-muted font-bold">Vị trí mời</span>
                    <span className="px-2 py-0.5 rounded-theme bg-pink-500/20 text-pink-300 border border-pink-500/20 text-[10px] font-semibold uppercase">
                      Thành viên
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase text-brand-text-muted font-bold">Người mời</span>
                    <span className="text-xs text-brand-text-main">
                      {invite.inviter || 'Leader'}
                    </span>
                  </div>
                  {invite.message && (
                    <p className="text-xs text-brand-text-muted mt-3 italic">"{invite.message}"</p>
                  )}
                </div>

                {isExpired(invite) ? (
                  <div className="mt-auto">
                    <div className="py-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-bold text-center">
                      Lời mời đã hết hạn
                    </div>
                  </div>
                ) : (
                  <div className="flex gap-3 mt-auto">
                    <button
                      onClick={() => onDeclineInvite(invite.id)}
                      className="flex-1 py-2.5 rounded-theme bg-brand-surface hover:bg-brand-surface-soft text-brand-text-muted hover:text-brand-text-main text-xs font-bold transition-all border border-theme"
                    >
                      Từ chối
                    </button>
                    <button
                      onClick={() => onAcceptInvite(invite.id)}
                      className="flex-1 py-2.5 rounded-theme bg-brand-accent hover:bg-brand-accent/80 text-brand-text-main text-xs font-bold transition-all shadow-theme-md flex items-center justify-center gap-1"
                    >
                      <BsCheck className="text-lg" /> Chấp nhận
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tournament Invitations - TEMPORARILY HIDDEN
      {tournamentInvitations.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-6">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
               <BsTrophy className="text-yellow-500" /> Lời mời tham gia giải đấu ({tournamentInvitations.length})
            </h3>
            <div className="h-px bg-white/10 flex-1 ml-4"></div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {tournamentInvitations.map((invite) => (
              <div
                key={invite.id}
                className="border border-yellow-500/30 rounded-2xl p-5 relative overflow-hidden group hover:border-yellow-500/60 transition-colors shadow-lg shadow-yellow-900/10 flex flex-col h-full bg-gradient-to-br from-white/5 to-white/[0.01]"
              >
                <div className="absolute top-0 left-0 w-1 h-full bg-yellow-500"></div>

                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl border border-white/10 bg-slate-800 flex items-center justify-center">
                        <BsTrophy className="text-yellow-500 text-xl" />
                    </div>
                    <div>
                      <h4 className="font-header text-lg text-white leading-none">{invite.tournamentName}</h4>
                      <div className="text-[10px] text-slate-500 mt-1 uppercase font-bold tracking-wider">Tournament Invitation</div>
                    </div>
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono">
                    {invite.createdAt ? new Date(invite.createdAt).toLocaleDateString() : ''}
                  </div>
                </div>

                <div className="bg-white/5 rounded-xl p-3 mb-4 flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] uppercase text-slate-500 font-bold">Đội mời</span>
                    <span className="text-xs font-bold text-white">
                      {invite.teamName}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase text-slate-500 font-bold">Người mời</span>
                    <span className="text-xs text-white">
                      {invite.invitedBy} (Leader)
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-3 italic">
                    "Mời bạn tham gia đội hình thi đấu giải {invite.tournamentName}"
                  </p>
                </div>

                <div className="flex gap-3 mt-auto">
                  <button
                    onClick={() => onDeclineTournamentInvite(invite.id)}
                    className="flex-1 py-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white text-xs font-bold transition-all border border-white/10"
                  >
                    Từ chối
                  </button>
                  <button
                    onClick={() => onAcceptTournamentInvite(invite.id)}
                    className="flex-1 py-2.5 rounded-lg bg-yellow-600 hover:bg-yellow-500 text-white text-xs font-bold transition-all shadow-lg shadow-yellow-600/30 flex items-center justify-center gap-1"
                  >
                    <BsCheck className="text-lg" /> Chấp nhận
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      */}

    </div>
  );
}
