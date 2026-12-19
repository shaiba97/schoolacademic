import { academicApiFetch } from "./client";

export type ApiNotification = {
  id: string;
  type?: string;
  title: string;
  body: string;
  status?: string;
  readAt?: string | null;
  createdAt: string;
};

export function listMyNotifications() {
  return academicApiFetch<ApiNotification[]>("/notifications/me");
}

export function markAllNotificationsRead() {
  return academicApiFetch<unknown>("/notifications/read-all", { method: "PUT" });
}
