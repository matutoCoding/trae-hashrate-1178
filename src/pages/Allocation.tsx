import { useState, useMemo } from "react";
import {
  Sparkles,
  TrendingUp,
  ShieldCheck,
  Bed,
  Calendar,
  Info,
} from "lucide-react";
import { useStore } from "@/store";
import { Badge, Card, Button } from "@/components/UI";
import {
  getAvailableBeds,
  calculateBedScore,
  formatDate,
} from "@/utils/allocation";
import type { BedType } from "@/types";
import { format, addDays, parseISO } from "date-fns";
import { zhCN } from "date-fns/locale";

const bedTypeLabels: Record<BedType, string> = {
  standard: "标准型",
  premium: "高级型",
  icu: "ICU型",
};

export default function AllocationPage() {
  const { beds, schedules } = useStore();
  const [selectedDate, setSelectedDate] = useState(formatDate(new Date()));
  const [showDetail, setShowDetail] = useState(true);

  const allocation = useMemo(() => {
    const available = getAvailableBeds(beds, schedules, selectedDate);
    const scored = available.map((b) => calculateBedScore(b, selectedDate, schedules));
    scored.sort((a, b) => b.score - a.score);
    return scored;
  }, [beds, schedules, selectedDate]);

  const occupiedCount = useMemo(() => {
    return schedules.filter(
      (s) => s.date === selectedDate && s.status !== "cancelled"
    ).length;
  }, [schedules, selectedDate]);

  const activeBedsCount = beds.filter((b) => b.status === "active").length;
  const utilization = activeBedsCount
    ? Math.round((occupiedCount / activeBedsCount) * 100)
    : 0;

  const weekStats = useMemo(() => {
    const result: { date: string; count: number; label: string }[] = [];
    for (let i = 0; i < 7; i++) {
      const d = addDays(parseISO(selectedDate), i - 3);
      const dateStr = formatDate(d);
      const count = schedules.filter(
        (s) => s.date === dateStr && s.status !== "cancelled"
      ).length;
      result.push({
        date: dateStr,
        count,
        label: format(d, "MM-dd EEE", { locale: zhCN }),
      });
    }
    return result;
  }, [schedules, selectedDate]);

  const maxCount = Math.max(...weekStats.map((d) => d.count), 1);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-4 gap-4">
        <Card className="p-0 overflow-hidden">
          <div className="px-6 py-5 bg-gradient-to-br from-primary-50 to-primary-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-primary-700 font-medium">可分配床位</p>
                <p className="text-3xl font-bold text-primary-800 mt-1">{allocation.length}</p>
              </div>
              <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm">
                <Bed className="w-6 h-6 text-primary-600" />
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-0 overflow-hidden">
          <div className="px-6 py-5 bg-gradient-to-br from-emerald-50 to-emerald-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-emerald-700 font-medium">当日占用</p>
                <p className="text-3xl font-bold text-emerald-800 mt-1">
                  {occupiedCount}
                  <span className="text-base font-normal opacity-70 ml-1">床</span>
                </p>
              </div>
              <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm">
                <Calendar className="w-6 h-6 text-emerald-600" />
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-0 overflow-hidden">
          <div className="px-6 py-5 bg-gradient-to-br from-amber-50 to-amber-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-amber-700 font-medium">资源利用率</p>
                <p className="text-3xl font-bold text-amber-800 mt-1">
                  {utilization}
                  <span className="text-base font-normal opacity-70 ml-1">%</span>
                </p>
              </div>
              <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm">
                <TrendingUp className="w-6 h-6 text-amber-600" />
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-0 overflow-hidden">
          <div className="px-6 py-5 bg-gradient-to-br from-violet-50 to-violet-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-violet-700 font-medium">分配算法</p>
                <p className="text-base font-bold text-violet-800 mt-2">智能择优</p>
              </div>
              <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm">
                <Sparkles className="w-6 h-6 text-violet-600" />
              </div>
            </div>
          </div>
        </Card>
      </div>

      <Card
        title="近7日排期分布"
        subtitle="了解床位负载情况，辅助排期决策"
        action={
          <div className="flex items-center gap-3">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
        }
      >
        <div className="flex items-end justify-between gap-3 h-40">
          {weekStats.map((day) => {
            const height = maxCount ? (day.count / maxCount) * 100 : 0;
            const isToday = day.date === selectedDate;
            return (
              <div key={day.date} className="flex-1 flex flex-col items-center gap-2">
                <div className="w-full flex items-end justify-center h-28">
                  <div
                    className={`w-full rounded-t-lg transition-all duration-300 ${
                      isToday
                        ? "bg-gradient-to-t from-primary-600 to-primary-400 shadow-md"
                        : "bg-gradient-to-t from-slate-200 to-slate-100"
                    }`}
                    style={{ height: `${Math.max(height, 8)}%` }}
                  />
                </div>
                <div className="text-center">
                  <p className={`text-xs font-medium ${isToday ? "text-primary-700" : "text-slate-500"}`}>
                    {day.label}
                  </p>
                  <p className={`text-xs mt-0.5 ${isToday ? "text-primary-600 font-semibold" : "text-slate-400"}`}>
                    {day.count}床
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <Card
        title={`${selectedDate} 床位分配排名`}
        subtitle="基于连续性、负载均衡、类型权重综合评分，评分最高者优先分配"
        action={
          <Button variant="ghost" size="sm" onClick={() => setShowDetail(!showDetail)}>
            <Info className="w-4 h-4 mr-1" />
            {showDetail ? "隐藏详情" : "显示详情"}
          </Button>
        }
      >
        {allocation.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <ShieldCheck className="w-8 h-8 text-slate-400" />
            </div>
            <p className="text-slate-600 font-medium">该日期无可用监测床位</p>
            <p className="text-sm text-slate-400 mt-1">
              所有床位均已被占用或处于停用/维护状态
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {allocation.map((item, index) => (
              <div
                key={item.bed.id}
                className={`p-5 rounded-xl border transition-all ${
                  index === 0
                    ? "bg-gradient-to-r from-primary-50 to-transparent border-primary-200"
                    : "bg-white border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg ${
                        index === 0
                          ? "bg-primary-600 text-white shadow-lg shadow-primary-600/30"
                          : index === 1
                            ? "bg-slate-500 text-white"
                            : index === 2
                              ? "bg-amber-500 text-white"
                              : "bg-slate-200 text-slate-500"
                      }`}
                    >
                      {index + 1}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-slate-800 text-lg">{item.bed.bedNo}</p>
                        <Badge variant="info">{bedTypeLabels[item.bed.type]}</Badge>
                        {index === 0 && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-primary-600 text-white text-xs font-medium rounded-md">
                            <Sparkles className="w-3 h-3" />
                            最优推荐
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-slate-500 mt-0.5">{item.bed.equipmentInfo}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-primary-600">{item.score}</p>
                    <p className="text-xs text-slate-400">综合评分</p>
                  </div>
                </div>
                {showDetail && (
                  <div className="mt-4 pt-4 border-t border-slate-100 ml-16">
                    <p className="text-xs font-medium text-slate-500 mb-2">评分依据</p>
                    <div className="flex flex-wrap gap-2">
                      {item.reasons.map((reason, i) => (
                        <span
                          key={i}
                          className="px-3 py-1 bg-slate-100 text-slate-600 text-xs rounded-full"
                        >
                          {reason}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
