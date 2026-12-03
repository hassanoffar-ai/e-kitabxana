/**
 * Peşə Kitabxanası - Dashboard Service Layer (PHP + MySQL REST API)
 */

import { apiRequest } from "./api-client";

export interface DashboardStats {
  totalTitles: number;
  totalCopies: number;
  availableCopies: number;
  borrowedCopies: number;
  overdueCopies: number;
  totalReaders: number;
  pendingReaders?: number;
  activeReservations?: number;
}

export interface TurnoverDataPoint {
  period: string;
  borrowed: number;
  returned: number;
}

export interface CategoryDistribution {
  name: string;
  count: number;
  color: string;
}

export interface OverdueAlert {
  id: string;
  readerName: string;
  readerCard: string;
  bookTitle: string;
  dueDate: string;
  daysOverdue: number;
  status: "gecikib" | "yaxinlasir";
}

export interface RecentActivity {
  id: string;
  readerName: string;
  bookTitle: string;
  inventoryNumber: string;
  action: "verilme" | "qaytarilma";
  timestamp: string;
}

export interface DashboardData {
  stats: DashboardStats;
  turnover: TurnoverDataPoint[];
  categories: CategoryDistribution[];
  overdueAlerts: OverdueAlert[];
  recentActivities: RecentActivity[];
}

export const initialZeroDashboardData: DashboardData = {
  stats: {
    totalTitles: 0,
    totalCopies: 0,
    availableCopies: 0,
    borrowedCopies: 0,
    overdueCopies: 0,
    totalReaders: 0,
  },
  turnover: [],
  categories: [],
  overdueAlerts: [],
  recentActivities: [],
};

export async function getDashboardData(): Promise<DashboardData> {
  return apiRequest<DashboardData>("/dashboard");
}
