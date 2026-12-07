import { useSyncExternalStore } from "react";

// ========================================
// THEME
//
// Light or dark, remembered per browser.
// First visits use the original brand's
// beige-and-teal light theme. An explicit
// preference is remembered per browser.
// ========================================

export type Theme = "light" | "dark";

const STORAGE_KEY = "adminTheme";

const listeners = new Set<() => void>();

function readStored(): Theme | null {
  try {
    const value =
      localStorage.getItem(STORAGE_KEY);

    return value === "light" ||
      value === "dark"
      ? value
      : null;
  } catch {
    return null;
  }
}

// The original beige-and-teal light theme is the brand default.
// A dark preference is still retained when an administrator has
// explicitly selected it before.
let current: Theme = readStored() ?? "light";

function apply(theme: Theme) {
  document.documentElement.classList.toggle(
    "dark",
    theme === "dark"
  );
}

// Called once from main.tsx before the
// first render, so there is no flash of
// the wrong theme.
export function initTheme() {
  apply(current);
}

export function setTheme(theme: Theme) {
  current = theme;

  apply(theme);

  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Private mode: the choice lasts for
    // this visit only.
  }

  listeners.forEach((listener) => listener());
}

export function toggleTheme() {
  setTheme(
    current === "dark" ? "light" : "dark"
  );
}

export function useTheme(): Theme {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);

      return () => listeners.delete(listener);
    },
    () => current
  );
}
