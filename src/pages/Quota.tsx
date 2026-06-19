import { useState, useMemo } from "react";
import {
  Trophy,
  Plus,
  Edit2,
  Trash2,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  Percent,
  UserPlus,
} from "lucide-react";
import { useStore } from "@/store";
import { Button, Badge, Card, Modal, Input, Select } from "@/components/UI";
import type { QuotaRule } from "@/types";
import { calculateQuotaAfterLevelChange } from "@/utils/allocation";

const ruleLabels: Record<QuotaRule, string> = {
  proportional: "按比例结转",
  reset: "清零重置",
};

function LevelConfig() {
  const { memberLevels, addMemberLevel, updateMemberLevel, deleteMemberLevel } = useStore();
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    quota: 4,
    upgradeRule: "proportional" as QuotaRule,
    downgradeRule: "reset" as QuotaRule,
    sortOrder: 1,
  });

  const sortedLevels = useMemo(
    () => [...memberLevels].sort((a, b) => a.sortOrder - b.sortOrder),
    [memberLevels]
  );

  const openCreate = () => {
    setEditingId(null);
    setForm({
      name: "",
      quota: 4,
      upgradeRule: "proportional",
      downgradeRule: "reset",
      sortOrder: memberLevels.length + 1,
    });
    setShowModal(true);
  };

  const openEdit = (level: (typeof memberLevels)[0]) => {
    setEditingId(level.id);
    setForm({
      name: level.name,
      quota: level.quota,
      upgradeRule: level.upgradeRule,
      downgradeRule: level.downgradeRule,
      sortOrder: level.sortOrder,
    });
    setShowModal(true);
  };

  const handleSubmit = () => {
    if (!form.name.trim()) return;
    if (editingId) {
      updateMemberLevel(editingId, form);
    } else {
      addMemberLevel(form);
    }
    setShowModal(false);
  };

  const levelColors = [
    "from-slate-500 to-slate-600",
    "from-slate-400 to-slate-500",
    "from-amber-500 to-amber-600",
    "from-violet-500 to-violet-600",
  ];

  return (
    <Card
      title="会员等级配置"
      subtitle="设置等级名称、监测额度及升降级额度结转规则"
      action={
        <Button icon={<Plus className="w-4 h-4" />} onClick={openCreate} size="sm">
          新增等级
        </Button>
      }
    >
      <div className="grid grid-cols-4 gap-4">
        {sortedLevels.map((level, index) => (
          <div
            key={level.id}
            className="relative group rounded-2xl overflow-hidden border border-slate-200 hover:shadow-card-hover transition-all"
          >
            <div
              className={`h-24 bg-gradient-to-br ${
                levelColors[index % levelColors.length]
              } p-4 text-white`}
            >
              <div className="flex items-start justify-between">
                <Trophy className="w-7 h-7 opacity-90" />
                <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                  <button
                    onClick={() => openEdit(level)}
                    className="w-7 h-7 bg-white/20 hover:bg-white/30 rounded-lg flex items-center justify-center"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  {memberLevels.length > 1 && (
                    <button
                      onClick={() => deleteMemberLevel(level.id)}
                      className="w-7 h-7 bg-white/20 hover:bg-red-500/60 rounded-lg flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
              <p className="text-2xl font-bold mt-3">{level.name}</p>
            </div>
            <div className="p-4 bg-white space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-500">周期额度</span>
                <span className="text-lg font-bold text-slate-800">{level.quota} 次</span>
              </div>
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1 text-slate-500">
                    <ArrowUpRight className="w-3 h-3 text-emerald-500" />
                    升级规则
                  </div>
                  <Badge variant="success" className="text-[10px]">
                    {ruleLabels[level.upgradeRule]}
                  </Badge>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1 text-slate-500">
                    <ArrowDownRight className="w-3 h-3 text-red-500" />
                    降级规则
                  </div>
                  <Badge variant="warning" className="text-[10px]">
                    {ruleLabels[level.downgradeRule]}
                  </Badge>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        title={editingId ? "编辑等级" : "新增等级"}
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowModal(false)}>
              取消
            </Button>
            <Button onClick={handleSubmit}>{editingId ? "保存" : "创建"}</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            label="等级名称"
            placeholder="如 白金会员"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <Input
            label="周期监测额度（次）"
            type="number"
            min={1}
            value={form.quota}
            onChange={(e) => setForm({ ...form, quota: parseInt(e.target.value) || 0 })}
          />
          <Select
            label="升级结转规则"
            value={form.upgradeRule}
            onChange={(e) => setForm({ ...form, upgradeRule: e.target.value as QuotaRule })}
            options={[
              { value: "proportional", label: "按比例结转（推荐）" },
              { value: "reset", label: "清零重置为新等级额度" },
            ]}
          />
          <Select
            label="降级结转规则"
            value={form.downgradeRule}
            onChange={(e) => setForm({ ...form, downgradeRule: e.target.value as QuotaRule })}
            options={[
              { value: "proportional", label: "按比例结转" },
              { value: "reset", label: "清零重置为新等级额度（推荐）" },
            ]}
          />
          <Input
            label="排序权重"
            type="number"
            value={form.sortOrder}
            onChange={(e) => setForm({ ...form, sortOrder: parseInt(e.target.value) || 0 })}
          />
        </div>
      </Modal>
    </Card>
  );
}

function PatientQuota() {
  const { patients, memberLevels, changePatientLevel, addPatient } = useStore();
  const [showAddModal, setShowAddModal] = useState(false);
  const [showChangeModal, setShowChangeModal] = useState<string | null>(null);
  const [targetLevel, setTargetLevel] = useState("");
  const [preview, setPreview] = useState<{
    oldQuota: number;
    newQuota: number;
    fromName: string;
    toName: string;
    changeType: "upgrade" | "downgrade";
  } | null>(null);

  const [newPatient, setNewPatient] = useState({
    name: "",
    phone: "",
    memberLevelId: memberLevels[0]?.id || "",
  });

  const levelMap = useMemo(() => {
    const m = new Map(memberLevels.map((l) => [l.id, l]));
    return m;
  }, [memberLevels]);

  const handlePreviewChange = (patientId: string, toLevelId: string) => {
    const patient = patients.find((p) => p.id === patientId);
    const fromLevel = levelMap.get(patient?.memberLevelId || "");
    const toLevel = levelMap.get(toLevelId);
    if (!patient || !fromLevel || !toLevel) return;

    const changeType: "upgrade" | "downgrade" =
      toLevel.sortOrder > fromLevel.sortOrder ? "upgrade" : "downgrade";
    const newQuota = calculateQuotaAfterLevelChange(patient, fromLevel, toLevel, changeType);

    setPreview({
      oldQuota: patient.remainingQuota,
      newQuota,
      fromName: fromLevel.name,
      toName: toLevel.name,
      changeType,
    });
    setTargetLevel(toLevelId);
  };

  const confirmChange = () => {
    if (!showChangeModal || !targetLevel) return;
    changePatientLevel(showChangeModal, targetLevel, "系统管理员");
    setShowChangeModal(null);
    setTargetLevel("");
    setPreview(null);
  };

  const handleAddPatient = () => {
    if (!newPatient.name.trim()) return;
    const level = levelMap.get(newPatient.memberLevelId);
    addPatient({
      ...newPatient,
      remainingQuota: level?.quota || 0,
    });
    setNewPatient({ name: "", phone: "", memberLevelId: memberLevels[0]?.id || "" });
    setShowAddModal(false);
  };

  return (
    <Card
      title="会员额度管理"
      subtitle="查看受检者会员等级和剩余额度，支持升降级操作及额度结转预览"
      action={
        <Button icon={<UserPlus className="w-4 h-4" />} onClick={() => setShowAddModal(true)} size="sm">
          新增受检者
        </Button>
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-200">
              <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                受检者
              </th>
              <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                会员等级
              </th>
              <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                剩余额度
              </th>
              <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                联系电话
              </th>
              <th className="text-right py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                操作
              </th>
            </tr>
          </thead>
          <tbody>
            {patients.map((p) => {
              const level = levelMap.get(p.memberLevelId);
              const total = level?.quota || 0;
              const percent = total ? (p.remainingQuota / total) * 100 : 0;
              return (
                <tr
                  key={p.id}
                  className="border-b border-slate-100 hover:bg-slate-50 transition-colors"
                >
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 bg-gradient-to-br from-primary-500 to-primary-600 rounded-full flex items-center justify-center text-white text-sm font-semibold">
                        {p.name.charAt(0)}
                      </div>
                      <span className="font-medium text-slate-800">{p.name}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <Badge variant="info">{level?.name}</Badge>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-32 h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            percent > 50
                              ? "bg-emerald-500"
                              : percent > 20
                                ? "bg-amber-500"
                                : "bg-red-500"
                          }`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                      <span className="text-sm font-medium text-slate-700">
                        {p.remainingQuota} / {total}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-sm text-slate-600">{p.phone}</td>
                  <td className="py-3 px-4 text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowChangeModal(p.id)}
                      icon={<RefreshCw className="w-4 h-4" />}
                    >
                      升降级
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Modal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="新增受检者"
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowAddModal(false)}>
              取消
            </Button>
            <Button onClick={handleAddPatient}>创建</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            label="姓名"
            value={newPatient.name}
            onChange={(e) => setNewPatient({ ...newPatient, name: e.target.value })}
          />
          <Input
            label="联系电话"
            value={newPatient.phone}
            onChange={(e) => setNewPatient({ ...newPatient, phone: e.target.value })}
          />
          <Select
            label="会员等级"
            value={newPatient.memberLevelId}
            onChange={(e) => setNewPatient({ ...newPatient, memberLevelId: e.target.value })}
            options={memberLevels.map((l) => ({ value: l.id, label: `${l.name}（额度${l.quota}次）` }))}
          />
        </div>
      </Modal>

      <Modal
        open={!!showChangeModal}
        onClose={() => {
          setShowChangeModal(null);
          setPreview(null);
          setTargetLevel("");
        }}
        title="调整会员等级"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                setShowChangeModal(null);
                setPreview(null);
              }}
            >
              取消
            </Button>
            <Button onClick={confirmChange} disabled={!targetLevel}>
              确认调整
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Select
            label="目标等级"
            value={targetLevel}
            onChange={(e) =>
              showChangeModal && handlePreviewChange(showChangeModal, e.target.value)
            }
            options={[
              { value: "", label: "请选择目标等级" },
              ...memberLevels.map((l) => ({ value: l.id, label: l.name })),
            ]}
          />

          {preview && (
            <div className="p-4 bg-slate-50 rounded-xl space-y-3">
              <p className="text-sm font-medium text-slate-700 flex items-center gap-2">
                <Percent className="w-4 h-4 text-primary-600" />
                额度结转预览
              </p>
              <div className="flex items-center justify-between">
                <div className="text-center">
                  <Badge variant="warning">{preview.fromName}</Badge>
                  <p className="mt-2 text-2xl font-bold text-slate-800">{preview.oldQuota}</p>
                  <p className="text-xs text-slate-500">剩余额度</p>
                </div>
                <div className="flex flex-col items-center">
                  {preview.changeType === "upgrade" ? (
                    <ArrowUpRight className="w-6 h-6 text-emerald-500" />
                  ) : (
                    <ArrowDownRight className="w-6 h-6 text-red-500" />
                  )}
                  <span className="text-xs text-slate-400 mt-1">
                    {preview.changeType === "upgrade" ? "升级" : "降级"}
                  </span>
                </div>
                <div className="text-center">
                  <Badge variant="info">{preview.toName}</Badge>
                  <p className="mt-2 text-2xl font-bold text-primary-600">{preview.newQuota}</p>
                  <p className="text-xs text-slate-500">结转后额度</p>
                </div>
              </div>
              <p className="text-xs text-slate-500 text-center pt-2 border-t border-slate-200">
                按{preview.changeType === "upgrade" ? "升级" : "降级"}规则自动计算结转额度
              </p>
            </div>
          )}
        </div>
      </Modal>
    </Card>
  );
}

export default function QuotaPage() {
  return (
    <div className="space-y-6">
      <LevelConfig />
      <PatientQuota />
    </div>
  );
}
