export type QuotaRule = "proportional" | "reset";
export type BedType = "standard" | "premium" | "icu";
export type BedStatus = "active" | "inactive" | "maintenance";
export type ScheduleStatus = "scheduled" | "completed" | "cancelled";
export type ChangeType = "upgrade" | "downgrade" | "initial";
export type ModuleType = "schedule" | "allocation" | "quota" | "audit";

export interface MemberLevel {
  id: string;
  name: string;
  quota: number;
  upgradeRule: QuotaRule;
  downgradeRule: QuotaRule;
  sortOrder: number;
}

export interface Patient {
  id: string;
  name: string;
  memberLevelId: string;
  remainingQuota: number;
  phone: string;
}

export interface Bed {
  id: string;
  bedNo: string;
  type: BedType;
  status: BedStatus;
  equipmentInfo: string;
}

export interface Schedule {
  id: string;
  patientId: string;
  bedId: string;
  date: string;
  status: ScheduleStatus;
  createdAt: string;
}

export interface Report {
  id: string;
  scheduleId: string;
  result: string;
  doctor: string;
  readAt: string;
}

export interface LevelChange {
  id: string;
  patientId: string;
  fromLevelId: string | null;
  toLevelId: string;
  oldQuota: number;
  newQuota: number;
  changeType: ChangeType;
  operator: string;
  createdAt: string;
}

export interface OperationLog {
  id: string;
  module: ModuleType;
  action: string;
  detail: string;
  operator: string;
  createdAt: string;
}

export interface AllocationResult {
  bed: Bed;
  score: number;
  reasons: string[];
}
