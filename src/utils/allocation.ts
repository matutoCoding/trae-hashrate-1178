import { addDays, format, isAfter, parseISO } from "date-fns";
import type { Bed, Schedule, AllocationResult, Patient, MemberLevel } from "@/types";

export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? parseISO(date) : date;
  return format(d, "yyyy-MM-dd");
}

export function calculateBedScore(
  bed: Bed,
  date: string,
  allSchedules: Schedule[]
): AllocationResult {
  let score = 100;
  const reasons: string[] = [];

  const targetDate = parseISO(date);
  const prevDate = formatDate(addDays(targetDate, -1));
  const nextDate = formatDate(addDays(targetDate, 1));
  const sevenDaysAgo = addDays(targetDate, -7);

  const hasPrevBooking = allSchedules.some(
    (s) => s.bedId === bed.id && s.date === prevDate && s.status !== "cancelled"
  );
  const hasNextBooking = allSchedules.some(
    (s) => s.bedId === bed.id && s.date === nextDate && s.status !== "cancelled"
  );

  if (hasPrevBooking) {
    score += 30;
    reasons.push("前一日已有预约，连续分配避免碎片");
  }
  if (hasNextBooking) {
    score += 30;
    reasons.push("后一日已有预约，连续分配避免碎片");
  }

  const recentUsage = allSchedules.filter(
    (s) =>
      s.bedId === bed.id &&
      isAfter(parseISO(s.date), sevenDaysAgo) &&
      s.status !== "cancelled"
  ).length;
  score -= recentUsage * 10;
  if (recentUsage === 0) {
    reasons.push("近7日未使用，优先均衡负载");
  } else {
    reasons.push(`近7日已使用${recentUsage}次`);
  }

  if (bed.type === "standard") {
    score += 15;
    reasons.push("标准床位优先分配");
  } else if (bed.type === "premium") {
    score += 5;
    reasons.push("高级床位次优先");
  }

  return { bed, score, reasons };
}

export function getAvailableBeds(
  beds: Bed[],
  schedules: Schedule[],
  date: string
): Bed[] {
  const occupiedBedIds = new Set(
    schedules
      .filter((s) => s.date === date && s.status !== "cancelled")
      .map((s) => s.bedId)
  );
  return beds.filter(
    (b) => b.status === "active" && !occupiedBedIds.has(b.id)
  );
}

export function allocateBestBed(
  beds: Bed[],
  schedules: Schedule[],
  date: string
): AllocationResult | null {
  const availableBeds = getAvailableBeds(beds, schedules, date);
  if (availableBeds.length === 0) return null;

  const scored = availableBeds.map((bed) => calculateBedScore(bed, date, schedules));
  scored.sort((a, b) => b.score - a.score);
  return scored[0];
}

export function calculateQuotaAfterLevelChange(
  patient: Patient,
  fromLevel: MemberLevel,
  toLevel: MemberLevel,
  changeType: "upgrade" | "downgrade"
): number {
  const rule = changeType === "upgrade" ? toLevel.upgradeRule : toLevel.downgradeRule;

  if (rule === "reset") {
    return toLevel.quota;
  }

  const usageRatio = (fromLevel.quota - patient.remainingQuota) / fromLevel.quota;
  const newRemaining = Math.round(toLevel.quota * (1 - usageRatio));
  return Math.max(0, newRemaining);
}
