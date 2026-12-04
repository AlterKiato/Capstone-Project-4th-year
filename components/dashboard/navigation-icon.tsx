import type { NavigationIcon } from "@/lib/constants/dashboard-navigation";

type IconName = NavigationIcon | "feedback" | "checklist" | "workspace" | "history" | "mail" | "announcement" | "bookmark" | "bookmark-check" | "chevron-left" | "chevron-right" | "search" | "save" | "plus" | "link" | "trash";

const paths: Record<IconName, string> = {
    trash: "M3 6h18 M9 6V3h6v3 M5 6l1 15h12l1-15 M10 10v7 M14 10v7",
    link: "M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2 M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2",
    save: "M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h12l4 4v12a2 2 0 0 1-2 2Z M7 3v6h10V3 M7 21v-8h10v8",
    plus: "M12 5v14 M5 12h14",
    bookmark: "M6 3h12v18l-6-4-6 4Z",
    "bookmark-check": "M6 3h12v18l-6-4-6 4Z m3-12 2 2 4-4",
    "chevron-left": "m15 6-6 6 6 6",
    "chevron-right": "m9 6 6 6-6 6",
    search: "M21 21l-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z",
    announcement: "M3 10h4l13-6v16L7 14H3Z M7 10v4 m0 0 2 7h4l-2-5 M20 9l3-1 m-3 7 3 1",
    messages: "M3 3h13v10H8l-5 4Z M16 7h5v14l-5-4h-5v-4",
    home: "m3 10 9-7 9 7v11h-6v-7H9v7H3Z",
    document: "M6 3h8l4 4v14H6Z M14 3v5h4 M9 12h6 M9 16h6",
    group: "M16 21v-3a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v3 M14 4a4 4 0 0 1 0 8 M22 21v-3a4 4 0 0 0-4-4 M14 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
    users: "M18 21v-2a6 6 0 0 0-12 0v2 M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
    book: "M12 5c-3-2-6-2-10-1v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-4-1-7-1-10 1Z M12 5v15",
    bell: "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4",
    report: "M4 3h16v18H4Z M8 16v-4 M12 16V8 M16 16v-6",
    guide: "M12 17v.01 M9 8a3 3 0 1 1 5 2c-2 1-2 2-2 3 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z",
    menu: "M4 6h16 M4 12h16 M4 18h16",
    close: "m6 6 12 12 M6 18 18 6",
    collapse: "M4 3h16v18H4Z M9 3v18 m7-13-4 4 4 4",
    logout: "M9 3H4v18h5 M9 12h12 m-5-5 5 5-5 5",
    settings: "m10 3 4 0 .6 3 2 .9 2.8-.9 2 3.5-2.2 2v2l2.2 2-2 3.5-2.8-.9-2 .9-.6 3h-4l-.6-3-2-.9-2.8.9-2-3.5 2.2-2v-2l-2.2-2 2-3.5 2.8.9 2-.9Z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
    feedback: "M4 4h16v12H9l-5 4Z M8 8h8 M8 12h5",
    checklist: "m3 6 2 2 3-4 M11 6h10 m-18 7 2 2 3-4 M11 13h10 M4 20h3 M11 20h10",
    workspace: "M9 4H5v17h14V4h-4 M9 2h6v4H9Z M8 11h8 M8 15h8",
    history: "M5 12V3h9l5 5v3 M14 3v5h5 M21 17a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z M15 14v3l2 1",
    mail: "M3 5h18v14H3Z M3 7l9 7 9-7",
    eye: "M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
    pencil: "M4 20h4l11-11-4-4L4 16Z M13 7l4 4",
    copy: "M8 8h11v11H8Z M5 16H4V3h11v1",
    archive: "M3 4h18v5H3Z M5 9v11h14V9 M9 13h6",
    restore: "M4 4v6h6 M5.5 15a7 7 0 1 0 2-8L4 10",
    refresh: "M20 6v5h-5 M4 18v-5h5 M18.5 9A7 7 0 0 0 6 6l-2 2 M5.5 15A7 7 0 0 0 18 18l2-2",
    "chevron-down": "m6 9 6 6 6-6",
    "chevron-up": "m6 15 6-6 6 6",
    minus: "M5 12h14",
    send: "M3 21 21 3 M8 16l13-13 M3 21l5-13 13-5",
    maximize: "M8 3H3v5 M16 3h5v5 M21 16v5h-5 M8 21H3v-5",
    download: "M12 3v12 m-5-5 5 5 5-5 M4 21h16",
    "arrow-left": "M19 12H5 m6-6-6 6 6 6",
    "arrow-right": "M5 12h14 m-6-6 6 6-6 6",
    filter: "M3 5h18l-7 8v6l-4 2v-8Z",
};

export default function NavigationIcon({ name, size = 22 }: { name: IconName; size?: number }) {
    return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={paths[name]} /></svg>;
}
