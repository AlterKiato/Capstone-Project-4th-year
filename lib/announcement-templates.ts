/** Client-side writing presets only. Audience and publication use the existing server contract. */
export const announcementTemplates = [
    { id: "general", label: "General Announcement", title: "", message: "" },
    { id: "deadline", label: "Research Deadline", title: "Research Deadline: [Requirement]", message:
        "Requirement: [What must be submitted]\nDeadline: [Date and time, Philippine time]\nSubmission venue or channel: [Where to submit]\nResearch groups concerned: [Group names or scope]\n\nInstructions:\n[Required documents, format and submission steps]\n\nReminders:\n[What to check before submission and who to contact]" },
    { id: "proposal", label: "Proposal Defense", title: "Proposal Defense: [Research groups]", message:
        "Activity: Proposal Defense\nDate: [Date]\nTime: [Time, Philippine time]\nVenue: [Room or meeting instructions]\nResearch groups concerned: [Group names or scope]\n\nInstructions:\n[Presentation order, allotted time and required documents]\n\nReminders:\n[Arrival time, preparation and who to contact]" },
    { id: "final", label: "Final Oral Defense", title: "Final Oral Defense: [Research groups]", message:
        "Activity: Final Oral Defense\nDate: [Date]\nTime: [Time, Philippine time]\nVenue: [Room or meeting instructions]\nResearch groups concerned: [Group names or scope]\n\nInstructions:\n[Presentation order, allotted time and required manuscript copies]\n\nReminders:\n[Arrival time, presentation materials and who to contact]" },
    { id: "redefense", label: "Re-defense", title: "Re-defense: [Research groups]", message:
        "Activity: Re-defense\nDate: [Date]\nTime: [Time, Philippine time]\nVenue: [Room or meeting instructions]\nResearch groups concerned: [Group names or scope]\n\nInstructions:\n[Revisions to address, presentation requirements and supporting documents]\n\nReminders:\n[Preparation, arrival time and who to contact]" },
    { id: "validation", label: "Institutional Validation", title: "Institutional Validation: [Requirement]", message:
        "Activity or requirement: [What will be validated]\nDate or deadline: [Date]\nTime: [Time, Philippine time]\nVenue or submission channel: [Where to attend or submit]\nResearch groups concerned: [Group names or scope]\n\nInstructions:\n[Documents, validation steps and responsible office]\n\nReminders:\n[Preparation and who to contact]" },
] as const;

export type AnnouncementTemplate = typeof announcementTemplates[number];
export type AnnouncementContent = { title: string; message: string };
export function announcementTemplateNeedsConfirmation(content: AnnouncementContent, current: AnnouncementContent) {
    return Boolean(content.title.trim() || content.message.trim()) &&
        (content.title !== current.title || content.message !== current.message);
}
