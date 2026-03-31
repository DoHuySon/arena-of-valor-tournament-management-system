import { useState } from "react";
import { BsChevronDown, BsTrophy, BsPerson, BsHourglassSplit } from "react-icons/bs";

interface TeamGroupProps {
  title: string;
  count: number;
  type: "leader" | "member" | "pending";
  children: React.ReactNode;
  defaultExpanded?: boolean;
  action?: React.ReactNode;
}

export default function TeamGroup({
  title,
  count,
  type,
  children,
  defaultExpanded = false,
  action,
}: TeamGroupProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  const getIcon = () => {
    switch (type) {
      case "leader":
        return <BsTrophy className="text-lg" />;
      case "member":
        return <BsPerson className="text-lg" />;
      case "pending":
        return <BsHourglassSplit className="text-lg" />;
    }
  };

  const getColorClass = () => {
    switch (type) {
      case "leader":
        return "bg-warning-500/20 text-warning-400";
      case "member":
        return "bg-brand-accent-soft text-brand-accent";
      case "pending":
        return "bg-error-500/20 text-error-400";
    }
  };

  return (
    <div className="border border-theme rounded-2xl bg-brand-surface-soft overflow-hidden">
      <div className="w-full flex items-center p-4 hover:bg-brand-surface transition-colors gap-4">
        {/* Left section: Icon + Title */}
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex items-center gap-3 flex-1 min-w-0"
        >
          <div className={`w-8 h-8 rounded-theme flex items-center justify-center shrink-0 ${getColorClass()}`}>
            {getIcon()}
          </div>
          <span className="text-sm font-bold text-brand-text-main uppercase tracking-wider truncate">
            {title}
          </span>
        </button>
        
        {/* Center section: Count badge */}
        <span className={`text-xs px-2 py-0.5 rounded-theme shrink-0 ${
          type === 'pending' && count > 0
            ? 'bg-error-500/20 text-error-400 font-bold animate-pulse' 
            : 'bg-brand-surface text-brand-text-muted'
        }`}>
          {count}
        </span>
        
        {/* Right section: Chevron or Action */}
        {action ? (
          <div className="shrink-0">{action}</div>
        ) : (
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="shrink-0"
          >
            <BsChevronDown
              className={`${isExpanded ? 'text-brand-text-main' : 'text-brand-text-muted'} transition-transform duration-300 ${
                isExpanded ? "" : "-rotate-90"
              }`}
            />
          </button>
        )}
      </div>

      <div
        className={`transition-all duration-300 ease-in-out overflow-hidden ${
          isExpanded ? "max-h-[5000px] opacity-100" : "max-h-0 opacity-0"
        }`}
      >
        <div className="p-5 border-t border-theme">{children}</div>
      </div>
    </div>
  );
}
