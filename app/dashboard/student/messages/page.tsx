import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getDashboardAccount } from "@/lib/services/dashboard-account.service";
import MessagingWorkspace from "@/components/dashboard/messaging/messaging-workspace";

async function StudentMessages() {
    const account = await getDashboardAccount();
    if (!account || account.roleId !== 3) redirect("/dashboard");
    return <MessagingWorkspace />;
}
export default function Page() { return <Suspense fallback={<main><p role="status">Loading messages…</p></main>}><StudentMessages /></Suspense>; }
