// src/features/common/hooks/useCloseOtherDropdown.ts
import { useEffect } from "react";

let activeCloseFn: (() => void) | null = null;

export const useCloseOtherDropdown = (isOpen: boolean, close: () => void) => {
  useEffect(() => {
    if (isOpen) {
      activeCloseFn?.();
      activeCloseFn = close;
    }
    return () => {
      if (activeCloseFn === close) {
        activeCloseFn = null;
      }
    };
  }, [isOpen, close]); 
};