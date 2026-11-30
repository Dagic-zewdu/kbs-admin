"use client";

import { useEffect, type RefObject } from "react";

/**
 * Closes a dropdown when the user taps or clicks outside it.
 * Don't close dropdowns on the input's blur: iOS Safari doesn't focus a tapped button, so the list
 * would close (and unmount) before the tap's click reaches the option.
 */
export function useCloseOutside(ref: RefObject<HTMLElement | null>, isOpen: boolean, close: () => void) {
  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) close();
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [ref, isOpen, close]);
}
