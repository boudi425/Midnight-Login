export type AnnouncementType = "General" | "Important" | "Tournament";

export type Announcement = {
    id: number;
    title: string;
    content: string;
    type: AnnouncementType;
    created_at: string;
};

export const ANNOUNCEMENT_TYPES: AnnouncementType[] = ["General", "Important", "Tournament"];

export const ANNOUNCEMENT_BADGE_STYLES: Record<AnnouncementType, string> = {
    General: "border-blue-400/25 bg-blue-500/10 text-blue-300",
    Important: "border-amber-400/40 bg-amber-500/15 text-amber-300",
    Tournament: "border-violet-400/35 bg-violet-500/15 text-violet-300",
};

export function formatAnnouncementDate(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
        return "";
    }
    return date.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
}
