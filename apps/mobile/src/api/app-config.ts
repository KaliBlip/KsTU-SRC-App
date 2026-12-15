import { supabase } from '@/lib/supabase';

export async function fetchReviewerSignInEnabled(): Promise<boolean> {
  const { data, error } = await supabase
    .from('app_public_config')
    .select('reviewer_sign_in_enabled')
    .eq('id', true)
    .maybeSingle();

  if (error) throw error;
  return data?.reviewer_sign_in_enabled ?? true;
}
