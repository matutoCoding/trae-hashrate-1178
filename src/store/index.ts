import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  MemberLevel,
  Patient,
  Bed,
  Schedule,
  Report,
  LevelChange,
  OperationLog,
  ModuleType,
  QuotaRule,
  BedType,
  BedStatus,
  AllocationResult,
} from "@/types";
import {
  allocateBestBed,
  calculateQuotaAfterLevelChange,
  formatDate,
} from "@/utils/allocation";
import { addDays } from "date-fns";

interface StoreState {
  memberLevels: MemberLevel[];
  patients: Patient[];
  beds: Bed[];
  schedules: Schedule[];
  reports: Report[];
  levelChanges: LevelChange[];
  operationLogs: OperationLog[];

  addBed: (bed: Omit<Bed, "id">) => void;
  updateBed: (id: string, data: Partial<Bed>) => void;

  addMemberLevel: (level: Omit<MemberLevel, "id">) => void;
  updateMemberLevel: (id: string, data: Partial<MemberLevel>) => void;
  deleteMemberLevel: (id: string) => void;

  addPatient: (patient: Omit<Patient, "id">) => void;
  changePatientLevel: (
    patientId: string,
    toLevelId: string,
    operator: string
  ) => { oldQuota: number; newQuota: number; fromLevelName: string; toLevelName: string } | null;

  createSchedule: (
    patientId: string,
    date: string
  ) => { schedule: Schedule; allocation: AllocationResult } | { error: string };
  cancelSchedule: (scheduleId: string, operator: string) => void;
  completeSchedule: (scheduleId: string) => void;

  addReport: (report: Omit<Report, "id">) => void;

  addLog: (module: ModuleType, action: string, detail: string, operator: string) => void;
}

const today = new Date();
const todayStr = formatDate(today);
const tomorrowStr = formatDate(addDays(today, 1));
const dayAfter = formatDate(addDays(today, 2));

const initialMemberLevels: MemberLevel[] = [
  { id: "lv1", name: "普通会员", quota: 4, upgradeRule: "proportional", downgradeRule: "reset", sortOrder: 1 },
  { id: "lv2", name: "银卡会员", quota: 8, upgradeRule: "proportional", downgradeRule: "proportional", sortOrder: 2 },
  { id: "lv3", name: "金卡会员", quota: 16, upgradeRule: "proportional", downgradeRule: "proportional", sortOrder: 3 },
  { id: "lv4", name: "钻石会员", quota: 30, upgradeRule: "reset", downgradeRule: "reset", sortOrder: 4 },
];

const initialPatients: Patient[] = [
  { id: "p1", name: "张伟", memberLevelId: "lv3", remainingQuota: 12, phone: "13800138001" },
  { id: "p2", name: "李娜", memberLevelId: "lv2", remainingQuota: 5, phone: "13800138002" },
  { id: "p3", name: "王强", memberLevelId: "lv1", remainingQuota: 2, phone: "13800138003" },
  { id: "p4", name: "赵敏", memberLevelId: "lv4", remainingQuota: 28, phone: "13800138004" },
  { id: "p5", name: "刘洋", memberLevelId: "lv2", remainingQuota: 3, phone: "13800138005" },
];

const initialBeds: Bed[] = [
  { id: "b1", bedNo: "S-001", type: "standard", status: "active", equipmentInfo: "多导睡眠监测仪" },
  { id: "b2", bedNo: "S-002", type: "standard", status: "active", equipmentInfo: "多导睡眠监测仪" },
  { id: "b3", bedNo: "S-003", type: "standard", status: "active", equipmentInfo: "多导睡眠监测仪" },
  { id: "b4", bedNo: "P-001", type: "premium", status: "active", equipmentInfo: "高端睡眠监测仪+吸氧设备" },
  { id: "b5", bedNo: "P-002", type: "premium", status: "active", equipmentInfo: "高端睡眠监测仪+吸氧设备" },
  { id: "b6", bedNo: "I-001", type: "icu", status: "maintenance", equipmentInfo: "ICU级睡眠监护系统" },
];

const initialSchedules: Schedule[] = [
  { id: "s1", patientId: "p1", bedId: "b1", date: todayStr, status: "scheduled", createdAt: new Date().toISOString() },
  { id: "s2", patientId: "p2", bedId: "b4", date: todayStr, status: "scheduled", createdAt: new Date().toISOString() },
  { id: "s3", patientId: "p3", bedId: "b2", date: tomorrowStr, status: "scheduled", createdAt: new Date().toISOString() },
  { id: "s4", patientId: "p1", bedId: "b1", date: tomorrowStr, status: "scheduled", createdAt: new Date().toISOString() },
];

const initialReports: Report[] = [];
const initialLevelChanges: LevelChange[] = [
  {
    id: "lc1",
    patientId: "p1",
    fromLevelId: "lv2",
    toLevelId: "lv3",
    oldQuota: 5,
    newQuota: 12,
    changeType: "upgrade",
    operator: "系统管理员",
    createdAt: new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString(),
  },
];
const initialOperationLogs: OperationLog[] = [];

function genId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      memberLevels: initialMemberLevels,
      patients: initialPatients,
      beds: initialBeds,
      schedules: initialSchedules,
      reports: initialReports,
      levelChanges: initialLevelChanges,
      operationLogs: initialOperationLogs,

      addBed: (bed) => {
        set({ beds: [...get().beds, { ...bed, id: genId("bed") }] });
        get().addLog("schedule", "新增床位", `新增床位 ${bed.bedNo}`, "系统管理员");
      },

      updateBed: (id, data) => {
        set({
          beds: get().beds.map((b) => (b.id === id ? { ...b, ...data } : b)),
        });
        get().addLog("schedule", "更新床位", `更新床位信息`, "系统管理员");
      },

      addMemberLevel: (level) => {
        set({ memberLevels: [...get().memberLevels, { ...level, id: genId("lv") }] });
        get().addLog("quota", "新增等级", `新增会员等级 ${level.name}`, "系统管理员");
      },

      updateMemberLevel: (id, data) => {
        set({
          memberLevels: get().memberLevels.map((lv) =>
            lv.id === id ? { ...lv, ...data } : lv
          ),
        });
        get().addLog("quota", "更新等级", `更新会员等级配置`, "系统管理员");
      },

      deleteMemberLevel: (id) => {
        const level = get().memberLevels.find((l) => l.id === id);
        set({ memberLevels: get().memberLevels.filter((l) => l.id !== id) });
        if (level) {
          get().addLog("quota", "删除等级", `删除会员等级 ${level.name}`, "系统管理员");
        }
      },

      addPatient: (patient) => {
        set({ patients: [...get().patients, { ...patient, id: genId("p") }] });
        get().addLog("quota", "新增会员", `新增受检者 ${patient.name}`, "系统管理员");
      },

      changePatientLevel: (patientId, toLevelId, operator) => {
        const { patients, memberLevels, levelChanges } = get();
        const patient = patients.find((p) => p.id === patientId);
        const toLevel = memberLevels.find((l) => l.id === toLevelId);
        if (!patient || !toLevel) return null;

        const fromLevel = memberLevels.find((l) => l.id === patient.memberLevelId);
        if (!fromLevel) return null;

        const changeType: "upgrade" | "downgrade" =
          toLevel.sortOrder > fromLevel.sortOrder ? "upgrade" : "downgrade";
        const newQuota = calculateQuotaAfterLevelChange(
          patient,
          fromLevel,
          toLevel,
          changeType
        );
        const oldQuota = patient.remainingQuota;

        set({
          patients: patients.map((p) =>
            p.id === patientId
              ? { ...p, memberLevelId: toLevelId, remainingQuota: newQuota }
              : p
          ),
          levelChanges: [
            ...levelChanges,
            {
              id: genId("lc"),
              patientId,
              fromLevelId: patient.memberLevelId,
              toLevelId,
              oldQuota,
              newQuota,
              changeType,
              operator,
              createdAt: new Date().toISOString(),
            },
          ],
        });

        get().addLog(
          "audit",
          changeType === "upgrade" ? "会员升级" : "会员降级",
          `${patient.name}: ${fromLevel.name} → ${toLevel.name}, 额度 ${oldQuota} → ${newQuota}`,
          operator
        );

        return {
          oldQuota,
          newQuota,
          fromLevelName: fromLevel.name,
          toLevelName: toLevel.name,
        };
      },

      createSchedule: (patientId, date) => {
        const { patients, beds, schedules } = get();
        const patient = patients.find((p) => p.id === patientId);
        if (!patient) return { error: "受检者不存在" };

        if (patient.remainingQuota <= 0) {
          return { error: "剩余额度不足，请先升级会员等级或充值" };
        }

        const allocation = allocateBestBed(beds, schedules, date);
        if (!allocation) {
          return { error: "该日期无可用监测床" };
        }

        const newSchedule: Schedule = {
          id: genId("s"),
          patientId,
          bedId: allocation.bed.id,
          date,
          status: "scheduled",
          createdAt: new Date().toISOString(),
        };

        set({
          schedules: [...schedules, newSchedule],
          patients: patients.map((p) =>
            p.id === patientId ? { ...p, remainingQuota: p.remainingQuota - 1 } : p
          ),
        });

        get().addLog(
          "allocation",
          "自动排床",
          `${patient.name}(${date}) 分配床位 ${allocation.bed.bedNo}, 评分 ${allocation.score}`,
          "系统管理员"
        );

        return { schedule: newSchedule, allocation };
      },

      cancelSchedule: (scheduleId, operator) => {
        const { schedules, patients } = get();
        const schedule = schedules.find((s) => s.id === scheduleId);
        if (!schedule) return;

        set({
          schedules: schedules.map((s) =>
            s.id === scheduleId ? { ...s, status: "cancelled" } : s
          ),
          patients: patients.map((p) =>
            p.id === schedule.patientId
              ? { ...p, remainingQuota: p.remainingQuota + 1 }
              : p
          ),
        });

        get().addLog("schedule", "取消排期", `取消排期 ${scheduleId}，额度已返还`, operator);
      },

      completeSchedule: (scheduleId) => {
        set({
          schedules: get().schedules.map((s) =>
            s.id === scheduleId ? { ...s, status: "completed" } : s
          ),
        });
        get().addLog("schedule", "完成监测", `排期 ${scheduleId} 监测完成`, "系统管理员");
      },

      addReport: (report) => {
        set({ reports: [...get().reports, { ...report, id: genId("r") }] });
        get().addLog("schedule", "报告判读", `登记监测报告 ${report.scheduleId}`, report.doctor);
      },

      addLog: (module, action, detail, operator) => {
        set({
          operationLogs: [
            {
              id: genId("log"),
              module,
              action,
              detail,
              operator,
              createdAt: new Date().toISOString(),
            },
            ...get().operationLogs,
          ].slice(0, 500),
        });
      },
    }),
    { name: "sleep-monitor-store" }
  )
);
