## 1. 架构设计

```mermaid
graph TD
    A["前端应用 React 18"] --> B["路由层 React Router"]
    A --> C["状态管理层 Zustand"]
    A --> D["UI 组件层 Tailwind CSS + Lucide Icons"]
    C --> E["业务数据层 (Mock Data + localStorage)"]
    D --> F["监测排期模块"]
    D --> G["自动分配模块"]
    D --> H["等级额度模块"]
    D --> I["变更留痕模块"]
    E --> F
    E --> G
    E --> H
    E --> I
```

## 2. 技术描述

- **前端**：React@18 + TypeScript + Tailwind CSS@3 + Vite
- **初始化工具**：vite-init react-ts 模板
- **后端**：无（纯前端应用，使用 localStorage 持久化）
- **数据存储**：localStorage 存储，预置 Mock 数据
- **状态管理**：Zustand
- **路由**：react-router-dom
- **图标**：lucide-react
- **日期处理**：date-fns

## 3. 路由定义

| 路由 | 用途 |
|-------|---------|
| /schedule | 监测排期 - 床位建档与排期管理 |
| /schedule/report | 监测排期 - 报告判读登记 |
| /allocation | 自动分配 - 智能床位分配 |
| /quota | 等级额度 - 等级配置与额度管理 |
| /audit | 变更留痕 - 等级变更与操作日志 |

## 4. 数据模型

### 4.1 数据模型 ER 图

```mermaid
erDiagram
    BED ||--o{ SCHEDULE : "被分配"
    PATIENT }o--|| MEMBER_LEVEL : "属于"
    PATIENT ||--o{ SCHEDULE : "拥有"
    PATIENT ||--o{ LEVEL_CHANGE : "产生"
    SCHEDULE ||--o| REPORT : "生成"
    MEMBER_LEVEL {
        string id PK
        string name
        number quota
        string upgradeRule
        string downgradeRule
        number sortOrder
    }
    PATIENT {
        string id PK
        string name
        string memberLevelId FK
        number remainingQuota
        string phone
    }
    BED {
        string id PK
        string bedNo
        string type
        string status
        string equipmentInfo
    }
    SCHEDULE {
        string id PK
        string patientId FK
        string bedId FK
        string date
        string status
        string createdAt
    }
    REPORT {
        string id PK
        string scheduleId FK
        string result
        string doctor
        string readAt
    }
    LEVEL_CHANGE {
        string id PK
        string patientId FK
        string fromLevelId
        string toLevelId
        number oldQuota
        number newQuota
        string changeType
        string operator
        string createdAt
    }
    OPERATION_LOG {
        string id PK
        string module
        string action
        string detail
        string operator
        string createdAt
    }
```

### 4.2 核心数据结构定义

```typescript
// 会员等级
interface MemberLevel {
  id: string;
  name: string;
  quota: number;           // 周期监测额度
  upgradeRule: 'proportional' | 'reset';  // 升级结转规则
  downgradeRule: 'proportional' | 'reset'; // 降级结转规则
  sortOrder: number;
}

// 受检者/会员
interface Patient {
  id: string;
  name: string;
  memberLevelId: string;
  remainingQuota: number;  // 剩余可用额度
  phone: string;
}

// 监测床
interface Bed {
  id: string;
  bedNo: string;           // 床位编号
  type: 'standard' | 'premium' | 'icu';
  status: 'active' | 'inactive' | 'maintenance';
  equipmentInfo: string;
}

// 排期记录
interface Schedule {
  id: string;
  patientId: string;
  bedId: string;
  date: string;            // YYYY-MM-DD
  status: 'scheduled' | 'completed' | 'cancelled';
  createdAt: string;
}

// 监测报告
interface Report {
  id: string;
  scheduleId: string;
  result: string;
  doctor: string;
  readAt: string;
}

// 等级变更记录
interface LevelChange {
  id: string;
  patientId: string;
  fromLevelId: string | null;
  toLevelId: string;
  oldQuota: number;
  newQuota: number;
  changeType: 'upgrade' | 'downgrade' | 'initial';
  operator: string;
  createdAt: string;
}

// 操作日志
interface OperationLog {
  id: string;
  module: 'schedule' | 'allocation' | 'quota' | 'audit';
  action: string;
  detail: string;
  operator: string;
  createdAt: string;
}
```

### 4.3 床位分配算法说明

**择优分配评分机制（避免碎片 + 负载均衡）：**

```typescript
// 对每个空闲床位计算综合评分，取最高分
function calculateBedScore(bed: Bed, date: string, allSchedules: Schedule[]): number {
  let score = 100;

  // 1. 连续性评分 (避免碎片): 检查前后两天是否同一床位被占用
  const prevDate = addDays(date, -1);
  const nextDate = addDays(date, 1);
  const hasPrevBooking = allSchedules.some(
    s => s.bedId === bed.id && s.date === prevDate && s.status !== 'cancelled'
  );
  const hasNextBooking = allSchedules.some(
    s => s.bedId === bed.id && s.date === nextDate && s.status !== 'cancelled'
  );
  if (hasPrevBooking) score += 30;
  if (hasNextBooking) score += 30;

  // 2. 负载均衡评分: 优先分配近期使用频率较低的床位
  const recentUsage = allSchedules.filter(
    s => s.bedId === bed.id && isAfter(s.date, addDays(date, -7)) && s.status !== 'cancelled'
  ).length;
  score -= recentUsage * 10;

  // 3. 床位类型权重 (标准型优先分配)
  if (bed.type === 'standard') score += 15;
  if (bed.type === 'premium') score += 5;

  return score;
}
```

### 4.4 额度结转规则

```typescript
// 升降级时额度计算
function calculateQuotaAfterLevelChange(
  patient: Patient,
  fromLevel: MemberLevel,
  toLevel: MemberLevel,
  changeType: 'upgrade' | 'downgrade'
): number {
  const rule = changeType === 'upgrade' ? toLevel.upgradeRule : toLevel.downgradeRule;

  if (rule === 'reset') {
    return toLevel.quota;
  }

  // 按比例结转
  const usageRatio = (fromLevel.quota - patient.remainingQuota) / fromLevel.quota;
  const newRemaining = Math.round(toLevel.quota * (1 - usageRatio));
  return newRemaining;
}
```
