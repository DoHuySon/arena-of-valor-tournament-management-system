// ⭐ Đã thay thế icon từ lucide-react bằng SVG nội tuyến
interface Tab {
  id: "recruitment" | "interactions";
  label: string;
  icon: React.ReactNode;
}

const tabs: Tab[] = [
  { 
    id: "recruitment", 
    label: "Tuyển thành viên", 
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
        <circle cx="12" cy="12" r="10"></circle>
        <line x1="2" y1="12" x2="22" y2="12"></line>
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
      </svg>
    ) 
  },
  { 
    id: "interactions", 
    label: "Tương tác", 
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
        <circle cx="9" cy="7" r="4"></circle>
        <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
        <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
      </svg>
    ) 
  },
];

interface Props {
  activeTab: "recruitment" | "interactions";
  setActiveTab: (tab: "recruitment" | "interactions") => void;
}

export default function TabNavigation({ activeTab, setActiveTab }: Props) {
  // --- LOGIC GIỮ NGUYÊN ---
  // (Không có logic phức tạp ở đây)

  // --- LAYOUT ĐÃ ĐƯỢC TÁI CẤU TRÚC ---
  return (
    <div className="px-4 border-b border-white/10 flex-shrink-0">
      <nav className="flex -mb-px">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-3 font-semibold text-sm transition-all duration-200 border-b-2
              ${
                activeTab === tab.id
                  ? "text-white border-purple-500"
                  : "text-gray-400 border-transparent hover:text-white hover:border-gray-500"
              }`}
            role="tab"
            aria-selected={activeTab === tab.id}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

