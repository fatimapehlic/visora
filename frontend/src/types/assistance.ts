export type RequestStatus =
    | "pending"
    | "accepted"
    | "in_progress"
    | "completed"
    | "cancelled"
    | "expired";

export type AssistanceRequest = {
    id: string;
    requesterId: string;
    volunteerId: string | null;
    status: RequestStatus;
    createdAt: number;
};