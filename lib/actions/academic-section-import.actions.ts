"use server";

import * as academicImport from "@/lib/services/academic-section-import.service";

export async function previewAcademicSectionImportAction(form: FormData) {
    return academicImport.previewAcademicSectionImport(form);
}
export async function confirmAcademicSectionImportAction(form: FormData) {
    return academicImport.confirmAcademicSectionImport(form);
}
