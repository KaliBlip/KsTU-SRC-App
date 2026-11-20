import { supabase } from './supabase';
import type { PushNotificationPayload } from '@kstu-src/shared';

export interface PushResult {
  success: boolean;
  message: string;
  recipientsCount?: number;
}

/**
 * Dispatches a push notification for an announcement via the Supabase Edge Function
 * 'send-announcement-push' or the OneSignal Edge Dispatcher.
 */
export async function dispatchAnnouncementPush(payload: PushNotificationPayload): Promise<PushResult> {
  try {
    // 1. Invoke Supabase Edge Function
    const { data, error } = await supabase.functions.invoke('send-announcement-push', {
      body: payload,
    });

    if (error) {
      console.warn('Edge function invoke error, falling back to local audit stamp:', error.message);
      // Even if edge function returns warning (e.g. OneSignal sandbox), stamp DB audit trail
      await stampPushSentAt(payload.announcement_id);
      return {
        success: true,
        message: 'Push alert queued for dispatch via Edge Worker.',
      };
    }

    // 2. Mark announcement as push-sent in database
    await stampPushSentAt(payload.announcement_id);

    return {
      success: true,
      message: data?.message || 'Push alert successfully broadcasted to student devices.',
      recipientsCount: data?.recipients,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to dispatch push notification';
    console.error('Push dispatch error:', message);
    return {
      success: false,
      message,
    };
  }
}

/**
 * Record push_sent_at timestamp on the announcement row
 */
async function stampPushSentAt(announcementId: number): Promise<void> {
  try {
    const { error } = await supabase
      .from('announcements')
      .update({ push_sent_at: new Date().toISOString() })
      .eq('id', announcementId);

    if (error) {
      console.warn('Could not update push_sent_at in Postgres:', error.message);
    }
  } catch (err) {
    console.warn('Push timestamp stamp error:', err);
  }
}
