"use server";
import { readRevisions, respondToRevision } from "@/lib/services/revision.service";

export async function readRevisionsAction(input: unknown) { return readRevisions(input); }
export async function respondToRevisionAction(input: unknown) {
    // The acknowledged DTO updates the editor in place. Other views read current data on entry.
    return respondToRevision(input);
}
