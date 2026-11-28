import DashboardHeader from "@/components/dashboard/dashboard-header";

export default function LoadingRepository() {
    return <main className="dashboard-page">
        <DashboardHeader title="Research Repository" description="Browse research approved by an Adviser and published by an Admin." />
        <p role="status" aria-busy="true">Loading published research…</p>
    </main>;
}
