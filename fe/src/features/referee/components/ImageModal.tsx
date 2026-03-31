import CloseIcon from "@mui/icons-material/Close";
import { ImageModalState } from "../types";

interface ImageModalProps {
  imageModal: ImageModalState;
  onClose: () => void;
}

export const ImageModal: React.FC<ImageModalProps> = ({ imageModal, onClose }) => {
  if (!imageModal.isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div className="relative max-w-5xl max-h-[90vh] w-full">
        <button
          onClick={onClose}
          className="absolute -top-10 right-0 text-white hover:text-gray-300 transition-colors"
        >
          <CloseIcon className="text-3xl" />
        </button>
        <p className="text-white text-lg font-semibold mb-3 text-center">
          {imageModal.title}
        </p>
        <img
          src={imageModal.imageUrl}
          alt={imageModal.title}
          className="w-full h-auto max-h-[80vh] object-contain rounded-lg"
          onClick={(e) => e.stopPropagation()}
        />
      </div>
    </div>
  );
};
