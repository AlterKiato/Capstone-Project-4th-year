"use server";
import { readAcademicPresentation } from "@/lib/services/academic-presentation.service";
export async function readAcademicPresentationAction(paperId: unknown) { return readAcademicPresentation(paperId); }
