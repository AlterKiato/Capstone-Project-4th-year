"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import styles from "./floating-panels.module.css";

type Panel = "messages" | "assistant";
// 370px Messages + 416px AI + 16px gap + two 24px viewport margins.
const wideQuery = "(min-width: " + (370 + 416 + 16 + 24 * 2) + "px)";
const subscribe = (notify: () => void) => { const media = window.matchMedia(wideQuery); media.addEventListener("change", notify); return () => media.removeEventListener("change", notify); };
const wideSnapshot = () => window.matchMedia(wideQuery).matches;
const bodySnapshot = () => document.body;
const subscribeBody = () => () => {};
const Context = createContext<{
    opened: Record<Panel, boolean>; foreground: Panel | null; wide: boolean; paired: boolean;
    open(panel: Panel): void; close(panel: Panel): void; visible(panel: Panel): boolean;
    register(panel: Panel): () => void; dock: HTMLDivElement | null;
} | null>(null);
export function FloatingPanelsProvider({ children }: { children: React.ReactNode }) {
    const [state, setState] = useState<{ opened: Record<Panel, boolean>; foreground: Panel | null }>({ opened: { messages: false, assistant: false }, foreground: null });
    const [available, setAvailable] = useState({ messages: false, assistant: false });
    const [dock, setDock] = useState<HTMLDivElement | null>(null);
    const wide = useSyncExternalStore(subscribe, wideSnapshot, () => false);
    const body = useSyncExternalStore(subscribeBody, bodySnapshot, () => null);
    const open = useCallback((panel: Panel) => setState(current => ({ opened: { ...current.opened, [panel]: true }, foreground: panel })), []);
    const close = useCallback((panel: Panel) => setState(current => {
        if (!current.opened[panel]) return current;
        const other = panel === "messages" ? "assistant" : "messages";
        return { opened: { ...current.opened, [panel]: false }, foreground: current.foreground === panel ? (current.opened[other] ? other : null) : current.foreground };
    }), []);
    const register = useCallback((panel: Panel) => {
        setAvailable(current => ({ ...current, [panel]: true }));
        return () => { setAvailable(current => ({ ...current, [panel]: false })); close(panel); };
    }, [close]);
    const value = useMemo(() => ({ ...state, wide, open, close, register, dock,
        paired: wide && available.messages && available.assistant && state.opened.messages && state.opened.assistant,
        visible: (panel: Panel) => state.opened[panel] && (wide || state.foreground === panel),
    }), [state, wide, open, close, register, dock, available]);
    return <Context.Provider value={value}>{children}{body && createPortal(
        <div ref={setDock} className={styles.dock} data-floating-dock="" data-tools={Number(available.messages) + Number(available.assistant)} role="group" aria-label="Quick tools" />, body
    )}</Context.Provider>;
}
export const useFloatingPanels = () => useContext(Context);
/** Portals retain the caller's Dialog context while escaping dashboard containing blocks. */
export function FloatingLauncher({ panel, children }: { panel: Panel; children: React.ReactNode }) {
    const context = useFloatingPanels(), register = context?.register;
    useEffect(() => register?.(panel), [register, panel]);
    return context ? (context.dock ? createPortal(<div className={styles.tool} data-floating-launcher={panel}>{children}</div>, context.dock) : null) : children;
}
export const floatingPanelClass = styles.panel;
