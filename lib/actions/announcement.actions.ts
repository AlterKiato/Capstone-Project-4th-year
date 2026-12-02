"use server";
import { mutateAnnouncement } from "@/lib/services/announcement.service";
export async function publishAnnouncementAction(input: unknown) { return mutateAnnouncement("publish", input); }
export async function editAnnouncementAction(input: unknown) { return mutateAnnouncement("edit", input); }
export async function archiveAnnouncementAction(input: unknown) { return mutateAnnouncement("archive", input); }
