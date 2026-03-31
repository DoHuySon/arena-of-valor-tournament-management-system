import { useState } from "react";
import { ImageModalState } from "../types";

export const useImageModal = () => {
  const [imageModal, setImageModal] = useState<ImageModalState>({
    isOpen: false,
    imageUrl: "",
    title: "",
  });

  const openImageModal = (imageUrl: string, title: string) => {
    setImageModal({ isOpen: true, imageUrl, title });
  };

  const closeImageModal = () => {
    setImageModal({ isOpen: false, imageUrl: "", title: "" });
  };

  return {
    imageModal,
    openImageModal,
    closeImageModal,
  };
};
