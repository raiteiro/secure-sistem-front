export interface IDashboardShortcut {
  id: number;
  label: string;
  routePath: string;
  icon: string;
  sortOrder: number;
}

export interface ICreateDashboardShortcutRequest {
  label: string;
  routePath: string;
  icon?: string | null;
}

export interface IReorderDashboardShortcutsRequest {
  orderedIds: number[];
}
