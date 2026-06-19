import { useState, useMemo } from "react";
import { NavLink, Routes, Route, useNavigate, useLocation } from "react-router-dom";
import {
  Plus,
  Bed,
  Calendar,
  FileCheck,
  Edit2,
  Trash2,
  X,
  Search,
} from "lucide-react";
import { useStore } from "@/store";
import { Button, Badge, Card, Modal, Input, Select, Textarea } from "@/components/UI";
import { format } from "date-fns";
import { zhCN } from "date-fns/locale";
import type { BedType, BedStatus } from "@/types";

const bedTypeLabels: Record<BedType, string> = {
  standard: "标准型",
  premium: "高级型",
  icu: "ICU型",
};

const bedStatusLabels: Record<BedStatus, { label: string; variant: "success" | "default" | "warning" }> = {
  active: { label: "运行中", variant: "success" },
  inactive: { label: "停用", variant: "default" },
  maintenance: { label: "维护中", variant: "warning" },
};

function BedManagement() {
  const { beds, addBed, updateBed } = useStore();
  const [showModal, setShowModal] = useState(false);
  const [editingBed, setEditingBed] = useState<string | null>(null);
  const [form, setForm] = useState({
    bedNo: "",
    type: "standard" as BedType,
    status: "active" as BedStatus,
    equipmentInfo: "",
  });

  const openCreate = () => {
    setEditingBed(null);
    setForm({ bedNo: "", type: "standard", status: "active", equipmentInfo: "" });
    setShowModal(true);
  };

  const openEdit = (bed: (typeof beds)[0]) => {
    setEditingBed(bed.id);
    setForm({
      bedNo: bed.bedNo,
      type: bed.type,
      status: bed.status,
      equipmentInfo: bed.equipmentInfo,
    });
    setShowModal(true);
  };

  const handleSubmit = () => {
    if (!form.bedNo.trim()) return;
    if (editingBed) {
      updateBed(editingBed, form);
    } else {
      addBed(form);
    }
    setShowModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-800">监测床位管理</h3>
          <p className="text-sm text-slate-500 mt-1">
            维护所有监测床位信息，包括床位编号、类型、运行状态及设备配置
          </p>
        </div>
        <Button icon={<Plus className="w-4 h-4" />} onClick={openCreate}>
          新增床位
        </Button>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  床位编号
                </th>
                <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  类型
                </th>
                <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  状态
                </th>
                <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  设备配置
                </th>
                <th className="text-right py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  操作
                </th>
              </tr>
            </thead>
            <tbody>
              {beds.map((bed) => (
                <tr key={bed.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-primary-50 rounded-lg flex items-center justify-center">
                        <Bed className="w-4 h-4 text-primary-600" />
                      </div>
                      <span className="font-medium text-slate-800">{bed.bedNo}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <Badge variant="info">{bedTypeLabels[bed.type]}</Badge>
                  </td>
                  <td className="py-3 px-4">
                    <Badge variant={bedStatusLabels[bed.status].variant}>
                      {bedStatusLabels[bed.status].label}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 text-sm text-slate-600">{bed.equipmentInfo}</td>
                  <td className="py-3 px-4 text-right">
                    <Button variant="ghost" size="sm" icon={<Edit2 className="w-4 h-4" />} onClick={() => openEdit(bed)}>
                      编辑
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        title={editingBed ? "编辑床位" : "新增床位"}
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowModal(false)}>
              取消
            </Button>
            <Button onClick={handleSubmit}>{editingBed ? "保存" : "创建"}</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            label="床位编号"
            placeholder="如 S-001"
            value={form.bedNo}
            onChange={(e) => setForm({ ...form, bedNo: e.target.value })}
          />
          <Select
            label="床位类型"
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value as BedType })}
            options={[
              { value: "standard", label: "标准型" },
              { value: "premium", label: "高级型" },
              { value: "icu", label: "ICU型" },
            ]}
          />
          <Select
            label="运行状态"
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value as BedStatus })}
            options={[
              { value: "active", label: "运行中" },
              { value: "inactive", label: "停用" },
              { value: "maintenance", label: "维护中" },
            ]}
          />
          <Textarea
            label="设备配置"
            placeholder="如 多导睡眠监测仪"
            value={form.equipmentInfo}
            onChange={(e) => setForm({ ...form, equipmentInfo: e.target.value })}
            rows={3}
          />
        </div>
      </Modal>
    </div>
  );
}

function ScheduleCalendar() {
  const navigate = useNavigate();
  const { patients, beds, schedules, createSchedule, cancelSchedule } = useStore();
  const [selectedDate, setSelectedDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [selectedPatient, setSelectedPatient] = useState("");
  const [showResult, setShowResult] = useState<{
    success: boolean;
    message: string;
    bedNo?: string;
    score?: number;
  } | null>(null);

  const dateSchedules = useMemo(() => {
    return schedules.filter((s) => s.date === selectedDate);
  }, [schedules, selectedDate]);

  const bedMap = useMemo(() => {
    const map = new Map<string, (typeof beds)[0]>();
    beds.forEach((b) => map.set(b.id, b));
    return map;
  }, [beds]);

  const patientMap = useMemo(() => {
    const map = new Map<string, (typeof patients)[0]>();
    patients.forEach((p) => map.set(p.id, p));
    return map;
  }, [patients]);

  const handleCreateSchedule = () => {
    if (!selectedPatient) {
      setShowResult({ success: false, message: "请先选择受检者" });
      return;
    }
    const result = createSchedule(selectedPatient, selectedDate);
    if ("error" in result) {
      setShowResult({ success: false, message: result.error });
    } else {
      setShowResult({
        success: true,
        message: "排期成功！",
        bedNo: result.allocation.bed.bedNo,
        score: result.allocation.score,
      });
      setSelectedPatient("");
    }
    setTimeout(() => setShowResult(null), 3000);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-800">排期管理</h3>
          <p className="text-sm text-slate-500 mt-1">
            受检者选择监测日期，系统自动择优分配床位，无需指定具体床位
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <Card className="col-span-1" title="新建排期" subtitle="选择日期和受检者即可">
          <div className="space-y-4">
            <Input
              label="监测日期"
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700">受检者</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <select
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 bg-white appearance-none"
                  value={selectedPatient}
                  onChange={(e) => setSelectedPatient(e.target.value)}
                >
                  <option value="">请选择受检者</option>
                  {patients.map((p) => {
                    const level = useStore
                      .getState()
                      .memberLevels.find((l) => l.id === p.memberLevelId);
                    return (
                      <option key={p.id} value={p.id}>
                        {p.name} - {level?.name || ""} (剩余{p.remainingQuota}次)
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>
            <Button
              icon={<Calendar className="w-4 h-4" />}
              className="w-full"
              onClick={handleCreateSchedule}
            >
              智能分配床位
            </Button>
            {showResult && (
              <div
                className={`p-3 rounded-lg text-sm ${
                  showResult.success
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-red-50 text-red-700 border border-red-200"
                }`}
              >
                <p className="font-medium">{showResult.message}</p>
                {showResult.success && showResult.bedNo && (
                  <p className="mt-1 text-xs opacity-80">
                    分配床位: {showResult.bedNo} · 综合评分: {showResult.score}
                  </p>
                )}
              </div>
            )}
          </div>
        </Card>

        <Card className="col-span-2" title={`${selectedDate} 床位安排`} subtitle="当日所有监测排期一览">
          {dateSchedules.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <Calendar className="w-12 h-12 mx-auto mb-3 opacity-40" />
              <p className="text-sm">当日暂无排期</p>
            </div>
          ) : (
            <div className="space-y-3">
              {dateSchedules.map((s) => {
                const bed = bedMap.get(s.bedId);
                const patient = patientMap.get(s.patientId);
                return (
                  <div
                    key={s.id}
                    className="flex items-center justify-between p-4 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center">
                        <Bed className="w-6 h-6 text-primary-600" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-slate-800">{patient?.name}</p>
                          <Badge variant="info">
                            {
                              useStore
                                .getState()
                                .memberLevels.find((l) => l.id === patient?.memberLevelId)?.name
                            }
                          </Badge>
                        </div>
                        <p className="text-sm text-slate-500 mt-0.5">
                          床位 {bed?.bedNo} · {bedTypeLabels[bed?.type || "standard"]} ·{" "}
                          {bed?.equipmentInfo}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          s.status === "scheduled"
                            ? "info"
                            : s.status === "completed"
                              ? "success"
                              : "default"
                        }
                      >
                        {s.status === "scheduled"
                          ? "待监测"
                          : s.status === "completed"
                            ? "已完成"
                            : "已取消"}
                      </Badge>
                      {s.status === "scheduled" && (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => navigate(`/schedule/report?scheduleId=${s.id}`)}
                            icon={<FileCheck className="w-4 h-4" />}
                          >
                            判读报告
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => cancelSchedule(s.id, "系统管理员")}
                            icon={<X className="w-4 h-4" />}
                          >
                            取消
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

function ReportRead() {
  const navigate = useNavigate();
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const preselectedScheduleId = params.get("scheduleId");

  const { schedules, patients, beds, reports, addReport, completeSchedule } = useStore();
  const [scheduleId, setScheduleId] = useState(preselectedScheduleId || "");
  const [result, setResult] = useState("");
  const [doctor, setDoctor] = useState("");

  const completedSchedules = schedules.filter(
    (s) => s.status !== "cancelled" && !reports.find((r) => r.scheduleId === s.id)
  );

  const handleSubmit = () => {
    if (!scheduleId || !result.trim() || !doctor.trim()) return;
    addReport({
      scheduleId,
      result,
      doctor,
      readAt: new Date().toISOString(),
    });
    completeSchedule(scheduleId);
    setResult("");
    setDoctor("");
    setScheduleId("");
  };

  const patientMap = new Map(patients.map((p) => [p.id, p]));
  const bedMap = new Map(beds.map((b) => [b.id, b]));

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-slate-800">报告判读登记</h3>
        <p className="text-sm text-slate-500 mt-1">登记监测报告判读结果，自动将排期设为完成状态</p>
      </div>

      <div className="grid grid-cols-2 gap-6">
        <Card title="新建判读">
          <div className="space-y-4">
            <Select
              label="选择排期"
              value={scheduleId}
              onChange={(e) => setScheduleId(e.target.value)}
              options={[
                { value: "", label: "请选择待判读排期" },
                ...completedSchedules.map((s) => {
                  const p = patientMap.get(s.patientId);
                  const b = bedMap.get(s.bedId);
                  return {
                    value: s.id,
                    label: `${s.date} - ${p?.name} (${b?.bedNo})`,
                  };
                }),
              ]}
            />
            <Textarea
              label="判读结果"
              placeholder="请输入详细的监测报告判读结论..."
              value={result}
              onChange={(e) => setResult(e.target.value)}
              rows={6}
            />
            <Input
              label="判读医生"
              placeholder="请输入判读医生姓名"
              value={doctor}
              onChange={(e) => setDoctor(e.target.value)}
            />
            <Button icon={<FileCheck className="w-4 h-4" />} onClick={handleSubmit}>
              提交判读
            </Button>
          </div>
        </Card>

        <Card title="判读历史" subtitle="最近登记的判读报告">
          {reports.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <FileCheck className="w-12 h-12 mx-auto mb-3 opacity-40" />
              <p className="text-sm">暂无判读记录</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {reports.map((r) => {
                const s = schedules.find((sc) => sc.id === r.scheduleId);
                const p = patientMap.get(s?.patientId || "");
                const b = bedMap.get(s?.bedId || "");
                return (
                  <div key={r.id} className="p-4 bg-slate-50 rounded-xl">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-medium text-slate-800">
                          {p?.name} <span className="text-slate-400 font-normal">({s?.date})</span>
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          床位 {b?.bedNo} · 判读医生: {r.doctor}
                        </p>
                      </div>
                      <Badge variant="success">已判读</Badge>
                    </div>
                    <p className="text-sm text-slate-600 mt-3 leading-relaxed">{r.result}</p>
                    <p className="text-xs text-slate-400 mt-2">
                      {format(new Date(r.readAt), "yyyy-MM-dd HH:mm", { locale: zhCN })}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

export default function SchedulePage() {
  const tabs = [
    { path: "/schedule", label: "床位管理", icon: Bed, end: true },
    { path: "/schedule/calendar", label: "排期管理", icon: Calendar },
    { path: "/schedule/report", label: "报告判读", icon: FileCheck },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 bg-white rounded-xl p-1.5 border border-slate-200 w-fit">
        {tabs.map((tab) => (
          <NavLink
            key={tab.path}
            to={tab.path}
            end={tab.end}
            className={({ isActive }) =>
              `flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                isActive
                  ? "bg-primary-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-800 hover:bg-slate-50"
              }`
            }
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </NavLink>
        ))}
      </div>

      <Routes>
        <Route index element={<BedManagement />} />
        <Route path="calendar" element={<ScheduleCalendar />} />
        <Route path="report" element={<ReportRead />} />
      </Routes>
    </div>
  );
}
