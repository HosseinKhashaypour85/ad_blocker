export interface BackendSender {
  address: string;
  reason: string;
  created_at: string;
}

export interface BackendReport {
  id: number;
  sender: string;
  reason: string;
  created_at: string;
  status: "new" | "reviewing" | "blocked" | "rejected";
}

export interface BackendAuditEvent {
  id: number;
  action: string;
  target: string;
  details: string;
  created_at: string;
}

export interface AdminSettings {
  sensitivity: number;
  nlpModules: {
    phishing: boolean;
    leetSpeak: boolean;
    realEstateLoan: boolean;
    shortUrls: boolean;
  };
  quietHours: {
    quietStart: string;
    quietEnd: string;
    holidayBlock: boolean;
    otpExempt: boolean;
    operatorNotice: boolean;
  };
  autoAction: "instant" | "suspend" | "log";
  crowdThreshold: number;
  crowdWindow: string;
}

export interface AdminSummary {
  total_reports: number;
  new_reports: number;
  blocked_senders: number;
  protected_senders: number;
}

async function panelRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    cache: "no-store",
    headers: {
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.error || `Panel API request failed (${response.status})`);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export async function fetchBackendBlocklist(): Promise<BackendSender[]> {
  const data = await panelRequest<{ items?: BackendSender[] }>("/api/admin/blocklist");
  return data.items ?? [];
}

export async function addBackendBlocklist(sender: string, reason: string): Promise<void> {
  await panelRequest<void>("/api/admin/blocklist", {
    method: "POST",
    body: JSON.stringify({ sender, reason }),
  });
}

export async function removeBackendBlocklist(sender: string): Promise<void> {
  await panelRequest<void>(`/api/admin/blocklist/${encodeURIComponent(sender)}`, {
    method: "DELETE",
  });
}

export async function fetchBackendReports(): Promise<BackendReport[]> {
  const data = await panelRequest<{ items?: BackendReport[] }>("/api/admin/reports");
  return data.items ?? [];
}

export async function updateBackendReport(
  id: string | number,
  status: BackendReport["status"]
): Promise<void> {
  await panelRequest<void>(`/api/admin/reports/${encodeURIComponent(String(id))}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export async function fetchBackendAudit(): Promise<BackendAuditEvent[]> {
  const data = await panelRequest<{ items?: BackendAuditEvent[] }>("/api/admin/audit");
  return data.items ?? [];
}

export async function fetchBackendRules(): Promise<{
  blocked_senders: BackendSender[];
  protected_senders: BackendSender[];
}> {
  return panelRequest("/api/admin/rules");
}

export async function addProtectedSender(sender: string, reason: string): Promise<void> {
  await panelRequest<void>("/api/admin/protected-senders", {
    method: "POST",
    body: JSON.stringify({ sender, reason }),
  });
}

export async function removeProtectedSender(sender: string): Promise<void> {
  await panelRequest<void>(`/api/admin/protected-senders/${encodeURIComponent(sender)}`, {
    method: "DELETE",
  });
}

export async function fetchAdminSettings(): Promise<AdminSettings | null> {
  const data = await panelRequest<{ settings?: AdminSettings | null }>("/api/admin/settings");
  return data.settings ?? null;
}

export async function saveAdminSettings(settings: AdminSettings): Promise<void> {
  await panelRequest<void>("/api/admin/settings", {
    method: "PUT",
    body: JSON.stringify(settings),
  });
}

export async function fetchAdminSummary(): Promise<AdminSummary> {
  return panelRequest("/api/admin/summary");
}

