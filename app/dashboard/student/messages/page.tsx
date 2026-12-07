import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getDashboardAccount } from "@/lib/services/dashboard-account.service";
import MessagingWorkspace from "@/components/dashboard/messaging/messaging-workspace";
import DashboardSkeleton from "@/components/dashboard/dashboard-skeleton";

async function StudentMessages() {
    const account = await getDashboardAccount();
    if (!account || account.roleId !== 3) redirect("/dashboard");
    return <MessagingWorkspace />;
}
export default function Page() { return <Suspense fallback={<DashboardSkeleton page="messages" />}><StudentMessages /></Suspense>; }
