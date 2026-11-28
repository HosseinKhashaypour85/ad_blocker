export type ReportStatus = "new" | "reviewing" | "blocked" | "rejected";
export type RiskLevel = "critical" | "high" | "medium" | "low";

export interface UrgentReportItem {
  id: string;
  sender: string;
  senderType: string;
  messagePreview: string;
  subNote: string;
  aiTag: string;
  aiTagVariant: "danger" | "teal" | "amber" | "info";
  aiIcon: string;
  reportCount: number;
  severityLabel: string;
  lastSeen: string;
  actionType: "block" | "warn" | "cut" | "suspend";
}

export interface ReportCase {
  id: string;
  caseCode: string;
  sender: string;
  operatorLabel: string;
  senderCategory: string;
  riskScore: number;
  riskLabel: string;
  riskVariant: "danger" | "amber" | "info" | "teal";
  status: ReportStatus;
  statusLabel: string;
  snippet: string;
  fullMessage: string;
  reportCount: number;
  lastReported: string;
  firstReported: string;
  lastSeenTime: string;
  aiConfidence: number;
  contentCategory: string;
  channelType: string;
  aiExplanation: string;
  complaints: {
    userLabel: string;
    time: string;
    text: string;
  }[];
}

export type OperatorFilter = "all" | "mci" | "irancell" | "rightel" | "org";

export interface BlocklistEntry {
  id: string;
  sender: string;
  operatorInfo: string;
  operatorKey: Exclude<OperatorFilter, "all">;
  senderType: "personal" | "commercial";
  senderTypeLabel: string;
  category: string;
  categoryVariant: "danger" | "amber" | "info" | "teal";
  reason: string;
  appliedDate: string;
  appliedTime: string;
  registrar: string;
  status: "global" | "probation";
  statusLabel: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  relativeTime: string;
  actorName: string;
  actorRole: string;
  actorInitials?: string;
  isAiActor?: boolean;
  actionType: "block" | "unblock" | "reject" | "config";
  actionLabel: string;
  target: string;
  targetSub: string;
  targetIcon: string;
  details: string;
}

export interface OperatorNodeStatus {
  id: string;
  name: string;
  status: string;
  pingMs: number;
  tokenExpiryDays: number;
}

