export interface DashboardStats {
  agents: number;
  activeChats: number;
  completedTasks: number;
  activeInstances: number;
}

export interface PerformanceDataPoint {
  date: string;
  incoming: number;
  outgoing: number;
}

export interface UnreadSummaryItem {
  origin: string;
  count: number;
}

export interface ActiveChatbot {
  title: string;
  flow_id: string;
  messageCount?: number;
}

export interface UserDashboardData {
  user: {
    id: number;
    uid: string;
    name: string;
    email: string;
    role: string;
    plan?: string;
    contact?: number;
    createdAt: string;
  };
  stats: DashboardStats;
  recentConversations: any[];
  unreadSummary: UnreadSummaryItem[];
  activeChatbots: ActiveChatbot[];
  performanceData: PerformanceDataPoint[];
  lastUpdated: string;
}

export interface AdminDashboardData {
  paid: number[];
  unpaid: number[];
  userLength: number;
  recentUsers: RecentUser[];
  orders: number[];
  orderLength: number;
  recentTransactions: RecentTransaction[];
  contactLength: number;
  chatLength: number;
  chatsByMonth: number[];
  messagesByMonth: number[];
  messageTypes: number[];
  agentLength: number;
  agentPerformance: AgentPerformance[];
  activeInstances: number;
  flowsLength: number;
  systemMetrics: SystemMetrics;
}

export interface RecentUser {
  id: number;
  name: string;
  email: string;
  plan: string;
  date: string;
}

export interface RecentTransaction {
  id: number;
  user: string;
  amount: string;
  plan: string;
  status: string;
  date: string;
}

export interface AgentPerformance {
  name: string;
  data: number[];
}

export interface SystemMetrics {
  serverLoad: number;
  memoryUsage: number;
  diskSpace: number;
  activeSessions: number;
}

export type DashboardRange = '7d' | '30d';

export interface StatCardData {
  title: string;
  value: number;
  icon: React.ReactNode;
  color: string;
  sparkData: number[];
  sub?: string;
}
