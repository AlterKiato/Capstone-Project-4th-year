"use client";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { automaticallyRefreshRoute } from "@/lib/page-refresh";
import { usePageRefresh } from "@/lib/hooks/use-page-refresh";

export default function AutomaticPageRefresh() {
    const pathname = usePathname(), router = useRouter();
    const [pending, startTransition] = useTransition();
    usePageRefresh(() => { startTransition(() => router.refresh()); }, automaticallyRefreshRoute(pathname), () => !pending, pathname);
    return null;
}
