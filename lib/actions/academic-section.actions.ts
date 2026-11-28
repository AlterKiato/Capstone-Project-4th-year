"use server";

import * as academic from "@/lib/services/academic-section.service";

export async function getAcademicSectionDirectoryAction() { return academic.getAcademicSectionDirectory(); }
export async function getOwnAcademicAffiliationAction() { return academic.getOwnAcademicAffiliation(); }
export async function createAcademicSectionAction(input: unknown) { return academic.createAcademicSection(input); }
export async function correctAcademicSectionAction(input: unknown) { return academic.correctAcademicSection(input); }
export async function setAcademicSectionActiveAction(input: unknown) { return academic.setAcademicSectionActive(input); }
export async function selectOwnAcademicSectionAction(input: unknown) { return academic.selectOwnAcademicSection(input); }
export async function setStudentAcademicAffiliationAction(input: unknown) { return academic.setStudentAcademicAffiliation(input); }
