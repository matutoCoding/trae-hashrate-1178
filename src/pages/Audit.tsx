import { useState, useMemo } from "react";
import {
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  FileText,
  User,
  Search,
  Filter,
} from "lucide-react";
import { useStore } from "@/store";
import { Badge, Card, Select } from "@/components/UI";
import type { ModuleType, ChangeType } from "@/types";
import { format } from "date-fns";
import { zhCN } from "date-fns/locale";

const moduleLabels: Record<ModuleType, string> = {
  schedule: "监测排期",
  allocation: "自动分配",
  quota: "等级额度",
  audit: "变更留痕",
};

const moduleColors: Record<ModuleType, string> = {
  schedule: "bg-blue-100 text-blue-700",
  allocation: "bg-emerald-100 text-emerald-700",
  quota: "bg-amber-100 text-amber-700",
  audit: "bg-violet-100 text-violet-700",
};

const changeTypeLabels: Record<ChangeType, { label: string; icon: typeof ArrowUpRight; color: string }> = {
  upgrade: { label: "升级", icon: ArrowUpRight, color: "text-emerald-600 bg-emerald-50" },
  downgrade: { label: "降级", icon: ArrowDownRight, color: "text-red-600 bg-red-50" },
  initial: { label: "初始", icon: FileText, color: "text-slate-600 bg-slate-50" },
};

function LevelChangeLog() {
  const { levelChanges, patients, memberLevels } = useStore();

  const patientMap = useMemo(() => new Map(patients.map((p) => [p.id, p])), [patients]);
  const levelMap = useMemo(
    () => new Map(memberLevels.map((l) => [l.id, l])),
    [memberLevels]
  );

  const sortedChanges = useMemo(
    () => [...levelChanges].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [levelChanges]
  );

  return (
    <Card
      title="会员等级变更记录"
      subtitle="完整记录每一次等级变更历史，包括升降级类型、额度结转详情"
    >
      {sortedChanges.length === 0 ? (
        <div className="text-center py-16 text-slate-400">
          <Clock className="w-12 h-12 mx-auto mb-3 opacity-40" />
          <p className="text-sm">暂无等级变更记录</p>
        </div>
      ) : (
        <div className="relative">
          <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-slate-200" />
          <div className="space-y-6">
            {sortedChanges.map((change, index) => {
              const patient = patientMap.get(change.patientId);
              const fromLevel = change.fromLevelId ? levelMap.get(change.fromLevelId) : null;
              const toLevel = levelMap.get(change.toLevelId);
              const info = changeTypeLabels[change.changeType];
              const Icon = info.icon;
              const isLeft = index % 2 === 0;

              return (
                <div key={change.id} className={`relative flex gap-6 ${isLeft ? "" : "flex-row-reverse"}`}>
                  <div className="relative z-10">
                    <div
                      className={`w-16 h-16 rounded-full flex items-center justify-center ${info.color} border-4 border-white shadow-md`}
                    >
                      <Icon className="w-7 h-7" />
                    </div>
                  </div>

                  <div className={`flex-1 ${isLeft ? "pl-2" : "pr-2 text-right"}`}>
                    <div className={`inline-block p-4 rounded-2xl border border-slate-200 bg-white shadow-card w-full max-w-md ${isLeft ? "text-left" : "text-right"}`}>
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
                            <User className="w-4 h-4 text-primary-600" />
                          </div>
                          <div>
                            <p className="font-semibold text-slate-800">{patient?.name}</p>
                            <p className="text-xs text-slate-500">{change.operator}</p>
                          </div>
                        </div>
                        <Badge variant={change.changeType === "upgrade" ? "success" : change.changeType === "downgrade" ? "danger" : "default"}>
                          {info.label}
                        </Badge>
                      </div>

                      <div className="flex items-center justify-between bg-slate-50 rounded-xl p-3">
                        <div className="text-center">
                          <p className="text-xs text-slate-500 mb-1">{fromLevel?.name || "无"}</p>
                          <p className="text-xl font-bold text-slate-700">{change.oldQuota}</p>
                          <p className="text-xs text-slate-400">额度</p>
                        </div>
                        <div className="flex flex-col items-center">
                          <ArrowUpRight className="w-5 h-5 text-primary-500" />
                        </div>
                        <div className="text-center">
                          <p className="text-xs text-slate-500 mb-1">{toLevel?.name}</p>
                          <p className="text-xl font-bold text-primary-600">{change.newQuota}</p>
                          <p className="text-xs text-slate-400">额度</p>
                        </div>
                      </div>

                      <p className="text-xs text-slate-400 mt-3 flex items-center gap-1 justify-end">
                        <Clock className="w-3 h-3" />
                        {format(new Date(change.createdAt), "yyyy-MM-dd HH:mm:ss", { locale: zhCN })}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </Card>
  );
}

function OperationLogs() {
  const { operationLogs } = useStore();
  const [filterModule, setFilterModule] = useState<string>("all");
  const [keyword, setKeyword] = useState("");

  const filteredLogs = useMemo(() => {
    return operationLogs.filter((log) => {
      if (filterModule !== "all" && log.module !== filterModule) return false;
      if (keyword && !log.detail.includes(keyword) && !log.action.includes(keyword)) return false;
      return true;
    });
  }, [operationLogs, filterModule, keyword]);

  return (
    <Card
      title="操作日志"
      subtitle="记录系统所有关键操作，支持按模块和关键词筛选查询"
      action={
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="搜索操作内容..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              className="pl-9 pr-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 w-52"
            />
          </div>
          <Select
            value={filterModule}
            onChange={(e) => setFilterModule(e.target.value)}
            options={[
              { value: "all", label: "全部模块" },
              { value: "schedule", label: "监测排期" },
              { value: "allocation", label: "自动分配" },
              { value: "quota", label: "等级额度" },
              { value: "audit", label: "变更留痕" },
            ]}
            className="!w-36"
          />
        </div>
      }
    >
      <div className="overflow-x-auto -mx-6 -my-2">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/50">
              <th className="text-left py-3 px-6 text-xs font-semibold text-slate-500 uppercase tracking-wider w-44">
                <div className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  时间
                </div>
              </th>
              <th className="text-left py-3 px-6 text-xs font-semibold text-slate-500 uppercase tracking-wider w-28">
                <div className="flex items-center gap-1">
                  <Filter className="w-3.5 h-3.5" />
                  模块
                </div>
              </th>
              <th className="text-left py-3 px-6 text-xs font-semibold text-slate-500 uppercase tracking-wider w-28">
                操作
              </th>
              <th className="text-left py-3 px-6 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                详情
              </th>
              <th className="text-right py-3 px-6 text-xs font-semibold text-slate-500 uppercase tracking-wider w-32">
                操作人
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredLogs.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center py-12 text-slate-400">
                  <FileText className="w-10 h-10 mx-auto mb-2 opacity-40" />
                  <p className="text-sm">暂无匹配的操作日志</p>
                </td>
              </tr>
            ) : (
              filteredLogs.map((log) => (
                <tr
                  key={log.id}
                  className="border-b border-slate-100 hover:bg-slate-50/80 transition-colors"
                >
                  <td className="py-3 px-6 text-xs text-slate-500 font-mono">
                    {format(new Date(log.createdAt), "yyyy-MM-dd HH:mm:ss", { locale: zhCN })}
                  </td>
                  <td className="py-3 px-6">
                    <span className={`inline-flex px-2 py-0.5 rounded-md text-xs font-medium ${moduleColors[log.module]}`}>
                      {moduleLabels[log.module]}
                    </span>
                  </td>
                  <td className="py-3 px-6 text-sm font-medium text-slate-700">{log.action}</td>
                  <td className="py-3 px-6 text-sm text-slate-600">{log.detail}</td>
                  <td className="py-3 px-6 text-sm text-slate-500 text-right">{log.operator}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

export default function AuditPage() {
  return (
    <div className="space-y-6">
      <LevelChangeLog />
      <OperationLogs />
    </div>
  );
}
