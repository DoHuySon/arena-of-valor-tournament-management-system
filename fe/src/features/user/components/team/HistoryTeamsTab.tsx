import { BsClockHistory } from "react-icons/bs";

interface HistoryTeamsTabProps {
  historyTeams: any[];
}

export default function HistoryTeamsTab({ historyTeams }: HistoryTeamsTabProps) {
  if (!historyTeams || historyTeams.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-brand-text-muted animate-fadeIn">
         <BsClockHistory className="text-4xl mb-3 opacity-50" />
         <p>Hiện tại bạn chưa có lịch sử đội nào.</p>
         <p className="text-xs mt-1 opacity-70">Dữ liệu sẽ được hiển thị khi bạn rời đội hoặc đội bị giải tán.</p>
      </div>
    );
  }

  return (
    <div className="animate-fadeIn">
      <div className="flex items-center gap-4 mb-6 opacity-80">
        <span className="text-sm font-bold text-brand-text-main uppercase tracking-widest bg-brand-surface-soft px-3 py-1.5 rounded-theme border border-theme">
          Đội đã giải tán / Rời đội
        </span>
        <div className="h-px bg-theme flex-1"></div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {historyTeams.map((team) => (
          <div key={team.teamId} className="flex flex-col h-full bg-brand-surface-soft border border-theme rounded-theme overflow-hidden transition-all group hover:bg-brand-accent/10">
            <div className="p-5 flex-1 flex flex-col">
              <div className="flex justify-between items-start mb-4">
                {team.teamLogo ? (
                    <img src={team.teamLogo} alt={team.teamName} className="w-12 h-12 rounded-xl object-cover shadow-inner" />
                ) : (
                    <div className="w-12 h-12 bg-brand-surface rounded-xl flex items-center justify-center text-brand-text-main font-bold shadow-inner text-xs">
                        {team.teamName?.substring(0, 3).toUpperCase()}
                    </div>
                )}
                
                <div className={`px-2 py-1 rounded-theme text-[10px] font-bold uppercase border whitespace-nowrap ml-2 ${
                    team.memberStatus === 'left' ? 'bg-yellow-500/20 text-yellow-500 border-yellow-500/30' :
                    team.memberStatus === 'removed' ? 'bg-red-500/20 text-red-500 border-red-500/30' :
                    'bg-brand-surface text-brand-text-muted border-theme'
                }`}>
                  {team.memberStatus === 'left' ? 'Đã rời' : 
                   team.memberStatus === 'removed' ? 'Bị loại' : 
                   team.teamStatus === 'deleted' ? 'Giải tán' : 'Không hoạt động'}
                </div>
              </div>
              <h3 className="font-bold text-brand-text-main text-lg mb-1">{team.teamName}</h3>
              <p className="text-xs text-brand-text-muted mb-4">
                Tham gia: {team.joinedAt ? new Date(team.joinedAt).toLocaleDateString() : 'N/A'}
              </p>
              
              <div className="mt-auto bg-brand-surface p-3 rounded-theme border border-theme">
                <div className="text-[10px] text-brand-text-muted font-bold uppercase mb-1">Vai trò cũ</div>
                <div className="flex items-center gap-2 text-sm text-brand-text-main">
                  {team.role || 'Member'}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
