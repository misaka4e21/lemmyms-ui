export type NavigationItem = {
  label: string;
  to: string;
  icon: string;
  prefixes?: string[];
  badge?: number;
};

export type NavigationGroup = {
  label: string;
  items: NavigationItem[];
};
