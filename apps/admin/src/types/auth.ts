import type { AdminModuleKey, UserRole } from '@kstu-src/shared';
import type { User } from '@supabase/supabase-js';

export interface AdminProfile {
  id: string;
  email: string;
  full_name?: string | null;
  role: UserRole;
  portfolio?: string | null;
  academic_year?: string | null;
  faculty_id?: number | null;
  dept_id?: number | null;
  program_id?: number | null;
  permissions?: AdminModuleKey[] | null;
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
  canAccess: (moduleKey: AdminModuleKey) => boolean;
  error: string | null;
}
