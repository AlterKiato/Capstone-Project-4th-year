"use server";
import { readResearchTracker } from "@/lib/services/research-tracker.service";
export async function readResearchTrackerAction(input: unknown) { return readResearchTracker(input); }
