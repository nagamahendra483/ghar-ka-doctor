export type Role = "admin" | "worker";

export interface Profile {
  id: string;
  full_name: string;
  role: Role;
  trade: string | null;
  active: boolean;
}

export interface Home {
  id: string;
  name: string;
  address: string | null;
  client_name: string | null;
  active: boolean;
}

export interface TimeEntry {
  id: string;
  worker_id: string;
  home_id: string;
  start_time: string;
  end_time: string | null;
  notes: string | null;
  approved: boolean;
  created_at: string;
  worker?: Pick<Profile, "full_name" | "trade">;
  home?: Pick<Home, "name" | "address" | "client_name">;
}
