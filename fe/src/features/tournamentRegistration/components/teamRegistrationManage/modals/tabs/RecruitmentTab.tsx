import { useState } from "react";
import { TeamDetailDTO } from "../../../../../../types/registration";
import WaitingListView from "../common/WaitingListView";
import PlayerSearchView from "../common/PlayerSearchView";

interface Props {
  team: TeamDetailDTO;
  registrationId: number | null;
  onRefresh: () => void;
  tournamentId: number;
}

type View = "waitingList" | "playerSearch";

// ⭐ Cấu trúc lại các view để dễ quản lý và thêm icon
const subViews = [
  {
    id: "waitingList" as View,
    label: "Danh sách chờ",
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
    ),
  },
  {
    id: "playerSearch" as View,
    label: "Bên ngoài hệ thống",
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
    ),
  },
];

export default function RecruitmentTab({
  team,
  onRefresh,
  tournamentId,
}: Props) {
  const [view, setView] = useState<View>("waitingList");

  return (
    <div>
      {/* Sub-view Navigation */}
      <div className="border-b border-white/10">
        <nav className="flex items-center gap-2 -mb-px">
          {subViews.map((subView) => (
            <button
              key={subView.id}
              onClick={() => setView(subView.id)}
              className={`flex items-center gap-2 px-4 py-3 font-semibold text-sm transition-all duration-200 ${
                view === subView.id
                  ? "text-purple-300 border-b-2 border-purple-400"
                  : "text-gray-400 hover:text-white hover:bg-white/5 rounded-t-md"
              }`}
            >
              {subView.icon}
              <span>{subView.label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Content Area */}
      <div className="pt-6">
        {view === "waitingList" && (
          <WaitingListView
            teamId={team.id}
            tournamentId={tournamentId}
            onRefresh={onRefresh}
          />
        )}
        {view === "playerSearch" && (
          <PlayerSearchView
            teamId={team.id}
            tournamentId={tournamentId}
            onInviteSent={onRefresh}
          />
        )}
      </div>
    </div>
  );
}
