import { BsCheckLg, BsXLg, BsEnvelope, BsTrophy } from "react-icons/bs";

interface InviteCardProps {
  invite: any;
  type: "team" | "tournament";
  onAccept: (id: number) => void;
  onDecline: (id: number) => void;
}

export default function InviteCard({
  invite,
  type,
  onAccept,
  onDecline,
}: InviteCardProps) {
  const isTeam = type === "team";
  const title = isTeam ? invite.teamName : invite.tournamentName;
  const subtitle = isTeam ? `Invited by: ${invite.inviterName || "Unknown"}` : `Role: ${invite.role || "Participant"}`;
  const date = new Date(invite.createdAt || Date.now()).toLocaleDateString();

  return (
    <div className="bg-brand-surface-soft rounded-2xl border border-theme overflow-hidden hover:border-brand-accent/50 transition-all duration-300 hover:shadow-theme-lg hover:-translate-y-1 flex flex-col">
      <div className="p-5 flex-1">
        <div className="flex items-start justify-between mb-4">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${isTeam ? 'bg-brand-accent/20 text-brand-accent' : 'bg-warning-500/20 text-warning-500'}`}>
            {isTeam ? <BsEnvelope className="text-2xl" /> : <BsTrophy className="text-2xl" />}
          </div>
          <span className="text-[10px] font-mono text-brand-text-muted bg-brand-surface px-2 py-1 rounded">
            {date}
          </span>
        </div>

        <h3 className="text-brand-text-main font-bold text-lg mb-1 truncate" title={title}>
          {title}
        </h3>
        <p className="text-brand-text-muted text-sm mb-4 truncate">
          {subtitle}
        </p>

        {isTeam && (
          <div className="text-xs text-brand-text-muted bg-brand-surface p-2 rounded-lg mb-4">
            "{invite.message || "Join us to conquer the arena!"}"
          </div>
        )}
      </div>

      <div className="p-4 bg-brand-surface border-t border-theme grid grid-cols-2 gap-3">
        <button
          onClick={() => onAccept(invite.id)}
          className="py-2 rounded-xl bg-success-500/10 hover:bg-success-500 hover:text-white text-success-500 font-bold text-sm transition-all flex items-center justify-center gap-2"
        >
          <BsCheckLg /> Accept
        </button>
        <button
          onClick={() => onDecline(invite.id)}
          className="py-2 rounded-xl bg-error-500/10 hover:bg-error-500 hover:text-white text-error-500 font-bold text-sm transition-all flex items-center justify-center gap-2"
        >
          <BsXLg /> Decline
        </button>
      </div>
    </div>
  );
}
