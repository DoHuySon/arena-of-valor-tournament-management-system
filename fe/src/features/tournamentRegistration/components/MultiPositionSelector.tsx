
type PositionKey = "TOP" | "JUNGLE" | "MID" | "ADC" | "SUPPORT" | "ALL";

const positions: { key: PositionKey; label: string; img?: string }[] = [
  { key: "TOP", label: "Đường trên", img: "/positions/Top.png" },
  { key: "JUNGLE", label: "Rừng", img: "/positions/Jungle.png" },
  { key: "MID", label: "Đường giữa", img: "/positions/Mid.png" },
  { key: "ADC", label: "Xạ thủ", img: "/positions/AD.png" },
  { key: "SUPPORT", label: "Hỗ trợ", img: "/positions/Support.png" },
  { key: "ALL", label: "Tất cả", img: "/positions/All.png" },
];

interface Props {
  selectedPositions: string[];
  onChange: (positions: string[]) => void;
}

export default function MultiPositionSelector({ selectedPositions, onChange }: Props) {

  const handlePositionClick = (positionKey: PositionKey) => {
    let newSelected = [...selectedPositions];

    if (positionKey === 'ALL') {
      // Logic: Toggle ALL
      // If ALL is currently selected (or all lanes are selected), deselect everything
      const isAllSelected = newSelected.includes('ALL') || (newSelected.length >= 5 && !newSelected.includes('ALL'));

      if (isAllSelected) {
        onChange([]);
      } else {
        // Select ALL and all individual lanes
        onChange(["TOP", "JUNGLE", "MID", "ADC", "SUPPORT", "ALL"]);
      }
      return;
    }

    // Logic for individual lanes
    if (newSelected.includes(positionKey)) {
      // Deselecting a lane
      newSelected = newSelected.filter(p => p !== positionKey);
      // If ALL was selected, remove it too because we no longer have all lanes
      if (newSelected.includes('ALL')) {
        newSelected = newSelected.filter(p => p !== 'ALL');
      }
    } else {
      // Selecting a lane
      newSelected.push(positionKey);
      // Check if we now have all 5 individual lanes
      const allLanes = ["TOP", "JUNGLE", "MID", "ADC", "SUPPORT"];
      const hasAllLanes = allLanes.every(lane => newSelected.includes(lane));

      if (hasAllLanes) {
        newSelected.push('ALL');
      }
    }

    onChange(newSelected);
  };

  const isSelected = (key: PositionKey) => selectedPositions.includes(key);

  return (
    <div className="w-full">
      <div className="grid grid-cols-3 lg:grid-cols-6 gap-3">
        {positions.map((position) => {
          const selected = isSelected(position.key);

          return (
            <button
              key={position.key}
              type="button"
              onClick={() => handlePositionClick(position.key)}
              className={`flex flex-col items-center gap-2 p-3 rounded-xl border relative transition-all duration-200 ${
                selected
                  ? "bg-gradient-to-b from-blue-600 to-purple-600 border-transparent shadow-lg ring-2 ring-blue-400/50 text-white"
                  : "bg-gray-800 border-gray-700 hover:border-gray-600 hover:bg-gray-750 text-gray-400"
              }`}
            >
              {/* Position Icon */}
              <div className={`w-12 h-12 lg:w-14 lg:h-14 overflow-hidden flex items-center justify-center ${selected ? "ring-2 ring-white/30 rounded-full" : ""}`}>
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
              <span className={`text-xs text-center font-medium ${selected ? "text-white" : "text-gray-400"}`}>
                {position.label}
              </span>

              {/* Checkmark for selected */}
              {selected && (
                <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-white shadow-sm"></div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
