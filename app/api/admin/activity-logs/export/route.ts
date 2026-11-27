import { currentReportAdmin } from "@/lib/services/admin-report.service";
import { getAdminActivityExport, recordActivityExportGeneration } from "@/lib/services/activity-log.service";
import { reportResponse } from "@/lib/reporting/report-response";

export async function POST(request: Request) {
    return reportResponse(request, { authorize: currentReportAdmin, getReport: getAdminActivityExport,
        recordGeneration: recordActivityExportGeneration,
        deniedMessage: "Activity log exports require an active Admin account.",
        unavailableMessage: "Activity log export is unavailable. Try again." });
}
