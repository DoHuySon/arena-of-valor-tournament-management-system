import React from 'react';

type PositionKey = "TOP" | "JUNGLE" | "MID" | "ADC" | "SUPPORT" | "ALL";

const positions: { key: PositionKey; label: string; img?: string }[] = [
  { key: "TOP", label: "Đường trên", img: "/positions/Top.png" },
  { key: "JUNGLE", label: "Rừng", img: "/positions/Jungle.png" },
  { key: "MID", label: "Đường giữa", img: "/positions/Mid.png" },
  { key: "ADC", label: "Xạ thủ", img: "/positions/AD.png" },
  { key: "SUPPORT", label: "Hỗ trợ", img: "/positions/Support.png" },
  { key: "ALL", label: "Tất cả", img: "/positions/All.png" },
];

interface PositionSelection {
  mainPosition: PositionKey | null;
  subPosition: PositionKey | null;
}

interface Props {
  value: PositionSelection;
  onChange: (selection: PositionSelection) => void;
}

export default function PositionSelector({ value, onChange }: Props) {

  const handlePositionClick = (positionKey: PositionKey) => {
    const { mainPosition, subPosition } = value;

    // Nếu click vào vị trí main hiện tại -> hủy main (KHÔNG tự động chuyển sub lên)
    if (mainPosition === positionKey) {
      onChange({
        mainPosition: null,
        subPosition: subPosition
      });
      return;
    }

    // Nếu click vào vị trí sub hiện tại -> hủy sub
    if (subPosition === positionKey) {
      onChange({
        mainPosition: mainPosition,
        subPosition: null
      });
      return;
    }

    // Nếu chưa có main position -> chọn làm main
    if (!mainPosition) {
      onChange({
        mainPosition: positionKey,
        subPosition: positionKey === 'ALL' ? null : subPosition // Nếu chọn ALL làm main, xóa sub
      });
      return;
    }

    // Nếu có main nhưng chưa có sub -> chọn làm sub
    if (!subPosition) {
      // Nếu đang chọn ALL làm sub mà main cũng là ALL thì không cho
      if (positionKey === 'ALL' && mainPosition === 'ALL') {
        return;
      }

      onChange({
        mainPosition: mainPosition,
        subPosition: positionKey
      });
      return;
    }

    // Nếu đã có cả main và sub -> KHÔNG cho chọn thêm
    // User phải hủy một trong hai trước mới được chọn lại
    return;
  };

  const getPositionState = (positionKey: PositionKey): 'main' | 'sub' | 'locked' | 'available' => {
    const { mainPosition, subPosition } = value;

    if (mainPosition === positionKey) return 'main';
    if (subPosition === positionKey) return 'sub';

    // Locked conditions:
    // 1. Đã có cả main và sub -> lock tất cả còn lại
    // 2. Main là ALL -> lock tất cả còn lại (vì ALL đã bao gồm mọi vị trí)
    if ((mainPosition && subPosition) || mainPosition === 'ALL') {
      return 'locked';
    }

    return 'available';
  };

  const getPositionStyles = (state: 'main' | 'sub' | 'locked' | 'available') => {
    switch (state) {
      case 'main':
        return "bg-[#c8aa6e] border-[#c8aa6e] shadow-lg ring-2 ring-[#c8aa6e]/50 cursor-pointer hover:bg-[#d4b76e]";
      case 'sub':
        return "bg-[#0b1426] border-[#c8aa6e]/50 shadow-lg ring-2 ring-[#c8aa6e]/30 cursor-pointer hover:border-[#c8aa6e]";
      case 'locked':
        return "bg-[#010a13] border-slate-700/30 cursor-not-allowed opacity-40";
      case 'available':
        return "bg-[#0b1426] border-slate-700 hover:border-[#c8aa6e]/50 hover:bg-[#0b1426]/80 cursor-pointer";
      default:
        return "bg-[#0b1426] border-slate-700";
    }
  };

  const getPositionLabel = (state: 'main' | 'sub' | 'locked' | 'available') => {
    switch (state) {
      case 'main':
        return { text: "VỊ TRÍ CHÍNH", color: "text-[#010a13]", bg: "bg-[#c8aa6e]/20" };
      case 'sub':
        return { text: "VỊ TRÍ PHỤ", color: "text-[#c8aa6e]", bg: "bg-[#c8aa6e]/10" };
      default:
        return null;
    }
  };

  const isClickable = (state: 'main' | 'sub' | 'locked' | 'available') => {
    return state !== 'locked';
  };

  const getInstructionText = () => {
    const { mainPosition, subPosition } = value;

    if (mainPosition === 'ALL') {
      return 'Đã chọn "Tất cả" - có thể chơi mọi vị trí - Click để hủy';
    }

    if (mainPosition && subPosition) {
      return 'Đã chọn đủ 2 vị trí - Click vào vị trí đã chọn để hủy';
    }

    if (mainPosition && !subPosition) {
      return 'Chọn vị trí phụ hoặc click vào vị trí chính để hủy';
    }

    if (!mainPosition && subPosition) {
      return 'Chọn vị trí chính hoặc click vào vị trí phụ để hủy';
    }

    return 'Chọn vị trí chính trước';
  };

  // Effect để tự động xóa sub khi main là ALL
  React.useEffect(() => {
    if (value.mainPosition === 'ALL' && value.subPosition) {
      onChange({
        mainPosition: value.mainPosition,
        subPosition: null
      });
    }
  }, [value.mainPosition, value.subPosition, onChange]);

  return (
    <div
      className="w-full bg-[#0b1426]/50 border border-[#c8aa6e]/20 rounded p-4 max-h-[80vh] overflow-y-auto"
      style={{
        scrollbarWidth: 'thin',
        scrollbarColor: 'rgba(200, 170, 110, 0.3) transparent'
      }}>
      <div className="flex justify-between items-center mb-4">
        <h4 className="text-xs font-bold text-[#c8aa6e] uppercase tracking-wider">Chọn Vị Trí Ưa Thích</h4>
        <span className="text-[10px] text-[#c8aa6e]/70 uppercase tracking-wide">
          {value.mainPosition === 'ALL' ? 'Tất Cả Vị Trí' : ''}
        </span>
      </div>

      {/* Dynamic Instructions */}
      <div className="mb-4 p-3 bg-[#010a13] border border-[#c8aa6e]/20 rounded">
        <div className="text-xs text-[#f0e6d2] mb-2 font-medium">{getInstructionText()}</div>

        {value.mainPosition !== 'ALL' && (
          <div className="space-y-1.5 mt-3">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-[#c8aa6e]"></div>
              <span className="text-[10px] text-[#f0e6d2]/80 uppercase tracking-wide">Vị trí chính - Click để hủy</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded border border-[#c8aa6e]"></div>
              <span className="text-[10px] text-[#f0e6d2]/80 uppercase tracking-wide">Vị trí phụ - Click để hủy</span>
            </div>
          </div>
        )}

        {value.mainPosition === 'ALL' && (
          <div className="flex items-center gap-2 mt-2 p-2 bg-[#c8aa6e]/10 border border-[#c8aa6e]/30 rounded">
            <span className="text-xs text-[#c8aa6e] font-semibold">
              ⭐ Đã chọn "Tất cả" - có thể chơi mọi vị trí
            </span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 lg:grid-cols-6 gap-3">
        {positions.map((position) => {
          const state = getPositionState(position.key);
          const label = getPositionLabel(state);
          const clickable = isClickable(state);

          return (
            <button
              key={position.key}
              type="button"
              onClick={() => clickable && handlePositionClick(position.key)}
              disabled={!clickable}
              className={`flex flex-col items-center gap-2 p-3 rounded border-2 relative transition-all duration-200 ${getPositionStyles(state)}`}
              aria-pressed={state === 'main' || state === 'sub'}
            >
              {/* Position Icon */}
              <div className={`w-12 h-12 lg:w-14 lg:h-14 overflow-hidden flex items-center justify-center rounded
                ${state === 'locked' ? "grayscale opacity-50" : ""}`}>
                {position.img ? (
                  <img
                    src={position.img}
                    alt={position.label}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="text-xl">🎮</div>
                )}
              </div>

              {/* Position Name */}
              <span className={`text-[10px] text-center font-bold uppercase tracking-wider ${state === 'locked' ? "text-slate-600" : state === 'main' ? "text-[#010a13]" : "text-[#f0e6d2]"
                }`}>
                {position.label}
              </span>

              {/* Selection Label */}
              {label && (
                <span className={`mt-1 inline-block px-2 py-0.5 text-[9px] rounded font-bold uppercase tracking-wider ${label.bg} ${label.color} border ${state === 'main' ? 'border-[#010a13]/20' : 'border-[#c8aa6e]/30'}`}>
                  {label.text}
                </span>
              )}

              {/* Priority Number */}
              {(state === 'main' || state === 'sub') && (
                <div className={`absolute -top-1 -right-1 w-6 h-6 rounded flex items-center justify-center text-xs font-bold border-2 ${state === 'main' ? 'bg-[#010a13] text-[#c8aa6e] border-[#c8aa6e]' : 'bg-[#c8aa6e]/20 text-[#c8aa6e] border-[#c8aa6e]'
                  }`}>
                  {state === 'main' ? '1' : '2'}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
