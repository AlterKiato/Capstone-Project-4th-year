"use server";
import { rememberStudentProject } from "@/lib/services/student-active-project.service";
export async function rememberStudentProjectAction(input: unknown) { return rememberStudentProject(input); }
