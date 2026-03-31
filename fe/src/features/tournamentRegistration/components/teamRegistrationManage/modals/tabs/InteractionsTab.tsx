import { useState } from "react";
import { TeamDetailDTO } from "../../../../../../types/registration";
import JoinRequestList from "../common/JoinRequestList";
import SentInvitationList from "../common/SentInvitationList";
import InteractionHistoryList from "../common/InteractionHistoryList";

interface Props {
  team: TeamDetailDTO;
  tournamentId: number;
  onRefresh: () => void;
}

type SubTab = "joinRequests" | "sentInvites" | "history";

const subTabs = [
  {
    id: "joinRequests" as SubTab,
    label: "Yêu cầu tham gia",
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 12h-8m4-4v8m9-4a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
    ),
  },
  {
    id: "sentInvites" as SubTab,
    label: "Lời mời đã gửi",
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
    ),
  },
  {
    id: "history" as SubTab,
    label: "Lịch sử",
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
    ),
  },
];

export default function InteractionsTab({ team, tournamentId, onRefresh }: Props) {
  // --- LOGIC GIỮ NGUYÊN ---
  const [activeSubTab, setActiveSubTab] = useState<SubTab>("joinRequests");

  // --- LAYOUT ĐÃ ĐƯỢC TÁI CẤU TRÚC ---
  return (
    <div className="space-y-4">
      {/* Sub-tab Navigation */}
      <div className="border-b border-white/10">
        <nav className="flex items-center gap-2 -mb-px">
          {subTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 font-semibold text-sm transition-all duration-200 ${
                activeSubTab === tab.id
                  ? "text-purple-300 border-b-2 border-purple-400"
                  : "text-gray-400 hover:text-white hover:bg-white/5 rounded-t-md"
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Content Area */}
      <div className="pt-2">
        {activeSubTab === "joinRequests" && (
          <JoinRequestList teamId={team.id} tournamentId={tournamentId} onRefresh={onRefresh} />
        )}
        {activeSubTab === "sentInvites" && (
          <SentInvitationList teamId={team.id} tournamentId={tournamentId} onRefresh={onRefresh} />
        )}
        {activeSubTab === "history" && (
          <InteractionHistoryList teamId={team.id} tournamentId={tournamentId} />
        )}
      </div>
    </div>
  );
}
