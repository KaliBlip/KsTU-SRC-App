import type { UserRole } from '@kstu-src/shared';
import type { User } from '@supabase/supabase-js';

export interface AdminProfile {
  id: string;
  email: string;
  full_name?: string | null;
  role: UserRole;
  department?: string | null;
  avatar_url?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface AuthState {
  user: User | null;
  profile: AdminProfile | null;
  role: UserRole | null;
  loading: boolean;
  isExecutive: boolean;
  error: string | null;
}
