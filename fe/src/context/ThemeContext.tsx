"use client";

import type React from "react";
import { createContext, useState, useContext, useEffect } from "react";

// Kiểu theme rõ ràng để tránh gõ sai
export type ThemeType = "moba" | "light" | "cyber";

type ThemeContextType = {
  theme: ThemeType;
  setTheme: (theme: ThemeType) => void;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const THEME_STORAGE_KEY = "theme";
const DEFAULT_THEME: ThemeType = "moba";

// Thứ tự xoay vòng khi bấm toggle
const themeCycle: ThemeType[] = ["moba", "light", "cyber"];

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [theme, setThemeState] = useState<ThemeType>(DEFAULT_THEME);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY) as ThemeType | null;
    const initialTheme = savedTheme && themeCycle.includes(savedTheme)
      ? savedTheme
      : DEFAULT_THEME;

    setThemeState(initialTheme);
    setIsInitialized(true);
  }, []);

  useEffect(() => {
    if (!isInitialized) return;

    localStorage.setItem(THEME_STORAGE_KEY, theme);

    // Gắn data-theme cho toàn bộ app
    document.documentElement.setAttribute("data-theme", theme);

    // Các theme không phải "light" sẽ coi như giao diện tối, giữ lại class .dark
    if (theme === "light") {
      document.documentElement.classList.remove("dark");
    } else {
      document.documentElement.classList.add("dark");
    }
  }, [theme, isInitialized]);

  const setTheme = (nextTheme: ThemeType) => {
    setThemeState(nextTheme);
  };

  const toggleTheme = () => {
    setThemeState((prev) => {
      const currentIndex = themeCycle.indexOf(prev);
      const nextIndex = currentIndex === -1 ? 0 : (currentIndex + 1) % themeCycle.length;
      return themeCycle[nextIndex];
    });
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
};
