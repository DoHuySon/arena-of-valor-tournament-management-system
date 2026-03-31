interface Props {
  title: string;
  onClose: () => void;
}

export default function ModalHeader({ title, onClose }: Props) {
  return (
    <div className="flex items-center justify-between p-5 border-b border-gray-700/60 flex-shrink-0">
      <h2 className="text-xl font-bold text-white tracking-wide">{title}</h2>
      <button
        onClick={onClose}
        className="p-2 rounded-full text-gray-400 hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-opacity-50 transition-colors"
        aria-label="Close modal"
      >
        <svg
          className="w-6 h-6"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M6 18L18 6M6 6l12 12"
          />
        </svg>
      </button>
    </div>
  );
}

