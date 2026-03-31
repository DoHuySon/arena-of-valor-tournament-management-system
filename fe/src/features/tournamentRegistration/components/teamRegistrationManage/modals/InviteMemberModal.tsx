import { useState } from 'react';
import { FiX, FiSearch, FiList, FiSend, FiUserPlus } from 'react-icons/fi';
import { createPortal } from 'react-dom';
import PlayerSearchView from './common/PlayerSearchView';
import WaitingListView from './common/WaitingListView';
import SentInvitationList from './common/SentInvitationList';
import JoinRequestList from './common/JoinRequestList';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  teamId: number;
  tournamentId: number;
  onInviteSuccess?: () => void;
  roleKey?: string;
  members?: any[];
}

const ROLE_NAMES: Record<string, string> = {
  'top': 'Đường Tà Thần',
  'jungle': 'Rừng',
  'mid': 'Đường Giữa',
  'ad': 'Xạ Thủ',
  'sp': 'Trợ Thủ',
  'reserve': 'Dự Bị'
};

type Tab = 'WAITING_LIST' | 'SEARCH' | 'SENT_INVITES' | 'JOIN_REQUESTS';

export default function InviteMemberModal({ isOpen, onClose, teamId, tournamentId, onInviteSuccess, roleKey, members = [] }: Props) {
  const [activeTab, setActiveTab] = useState<Tab>('WAITING_LIST');

  if (!isOpen) return null;

  const roleName = roleKey ? ROLE_NAMES[roleKey] : '';

  const tabs: { id: Tab; label: string; icon: any }[] = [
    { id: 'WAITING_LIST', label: 'Danh sách chờ', icon: FiList },
    { id: 'SEARCH', label: 'Tìm kiếm', icon: FiSearch },
    { id: 'SENT_INVITES', label: 'Lời mời đã gửi', icon: FiSend },
    { id: 'JOIN_REQUESTS', label: 'Yêu cầu tham gia', icon: FiUserPlus },
  ];

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[#020617]/80 backdrop-blur-md p-4 animate-fade-in">
      <div className="bg-[#0b101b] border border-[#c8aa6e]/30 rounded-xl w-full max-w-4xl h-[85vh] flex flex-col shadow-2xl relative overflow-hidden">
        {/* Header */}
        <div className="flex justify-between items-center p-5 border-b border-[#c8aa6e]/30 bg-[#0b1426]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#1e2328] border border-[#c8aa6e] rounded flex items-center justify-center text-[#c8aa6e]">
              <FiUserPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#f0e6d2] uppercase tracking-wide">
                Mời Thành Viên {roleName ? `- ${roleName}` : ''}
              </h3>
              <p className="text-[10px] text-slate-400">Tìm kiếm, mời thành viên và quản lý yêu cầu.</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors p-1">
            <FiX className="w-6 h-6" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-white/10 bg-[#0b1426]/50 px-5">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 text-xs font-bold uppercase tracking-wide transition-all border-b-2 ${
                activeTab === tab.id
                  ? 'border-[#c8aa6e] text-[#c8aa6e] bg-white/5'
                  : 'border-transparent text-slate-500 hover:text-slate-300 hover:bg-white/5'
              }`}
            >
              <tab.icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden relative bg-[#010a13]/50 p-6">
          <div className="h-full overflow-y-auto custom-scrollbar pr-2">
            {activeTab === 'WAITING_LIST' && (
              <WaitingListView
                teamId={teamId}
                tournamentId={tournamentId}
                onRefresh={onInviteSuccess}
              />
            )}
            {activeTab === 'SEARCH' && (
              <PlayerSearchView
                teamId={teamId}
                tournamentId={tournamentId}
                onInviteSent={onInviteSuccess || (() => {})}
                roleKey={roleKey}
              />
            )}
            {activeTab === 'SENT_INVITES' && (
              <SentInvitationList
                teamId={teamId}
                tournamentId={tournamentId}
                onRefresh={onInviteSuccess}
                members={members}
              />
            )}
            {activeTab === 'JOIN_REQUESTS' && (
              <JoinRequestList
                teamId={teamId}
                tournamentId={tournamentId}
                onRefresh={onInviteSuccess || (() => {})}
              />
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
