import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  CalendarClock,
  BedDouble,
  Trophy,
  FileText,
  Users,
  Moon,
} from "lucide-react";
import { useStore } from "@/store";
import { format } from "date-fns";
import { zhCN } from "date-fns/locale";

const navItems = [
  {
    path: "/schedule",
    label: "监测排期",
    icon: CalendarClock,
    desc: "床位建档 · 排期管理 · 报告判读",
  },
  {
    path: "/allocation",
    label: "自动分配",
    icon: BedDouble,
    desc: "择优分配 · 负载均衡 · 碎片避免",
  },
  {
    path: "/quota",
    label: "等级额度",
    icon: Trophy,
    desc: "等级配置 · 额度管理 · 升降级",
  },
  {
    path: "/audit",
    label: "变更留痕",
    icon: FileText,
    desc: "等级变更 · 操作日志 · 历史追溯",
  },
];

export default function Layout() {
  const location = useLocation();
  const { beds, schedules, patients } = useStore();

  const activeBeds = beds.filter((b) => b.status === "active").length;
  const todaySchedules = schedules.filter(
    (s) => s.date === format(new Date(), "yyyy-MM-dd") && s.status !== "cancelled"
  ).length;
  const totalPatients = patients.length;

  const currentNav = navItems.find(
    (item) =>
      location.pathname === item.path || location.pathname.startsWith(item.path + "/")
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <aside className="w-64 bg-gradient-to-b from-primary-800 to-primary-900 text-white flex flex-col">
        <div className="px-6 py-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/15 rounded-xl flex items-center justify-center">
              <Moon className="w-6 h-6 text-primary-200" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-wide">睡眠监测中心</h1>
              <p className="text-xs text-primary-200 mt-0.5">智能排床管理系统</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 py-4 px-3 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `block px-4 py-3 rounded-xl transition-all duration-200 group ${
                  isActive
                    ? "bg-white text-primary-800 shadow-lg shadow-black/20"
                    : "text-white/85 hover:bg-white/10 hover:text-white"
                }`
              }
            >
              <div className="flex items-center gap-3">
                <item.icon className="w-5 h-5" />
                <span className="font-medium text-sm">{item.label}</span>
              </div>
              <p
                className={`text-xs mt-1 ml-8 ${
                  location.pathname === item.path ||
                  location.pathname.startsWith(item.path + "/")
                    ? "text-primary-500"
                    : "text-white/50 group-hover:text-white/70"
                }`}
              >
                {item.desc}
              </p>
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-white/10">
          <div className="bg-white/10 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-white/70">运行中床位</span>
              <span className="font-semibold text-white">{activeBeds}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-white/70">今日监测</span>
              <span className="font-semibold text-white">{todaySchedules}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-white/70">在管会员</span>
              <span className="font-semibold text-white">{totalPatients}</span>
            </div>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 shadow-sm">
          <div>
            <h2 className="text-lg font-semibold text-slate-800">
              {currentNav?.label || "监测排期"}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {format(new Date(), "yyyy年MM月dd日 EEEE", { locale: zhCN })}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-slate-50 rounded-full px-4 py-2">
              <Users className="w-4 h-4 text-slate-400" />
              <span className="text-sm text-slate-600">系统管理员</span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-8 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
