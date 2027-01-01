import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { Mic, Send, Trash2 } from '@/components/ui/icons';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { brandPalette, roofiRadii, roofiSpacing, roofiTypography } from '@/constants/theme';
import { stopActiveChatAudio } from '@/lib/chat-audio-coordinator';
import { toast } from '@/lib/toast';
import { useTheme } from '@/theme/useTheme';

const MAX_RECORDING_MS = 5 * 60 * 1000; // 5 minutes

type RecordedAudio = {
  uri: string;
  name: string;
  mimeType: string;
  durationMs: number;
};

type Props = {
  disabled?: boolean;
  onRecorded: (audio: RecordedAudio) => void;
  onRecordingStateChange?: (recording: boolean) => void;
};

function formatDuration(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function VoiceNoteRecorder({
  disabled = false,
  onRecorded,
  onRecordingStateChange,
}: Props) {
  const theme = useTheme();
  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(audioRecorder);
  const [startedAt, setStartedAt] = useState<number>(0);
  const isRecordingRef = useRef(false);
  const stoppingRef = useRef(false);

  const restorePlaybackAudioMode = useCallback(async () => {
    try {
      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
      });
    } catch {
      // Ignore audio mode reset errors on teardown
    }
  }, []);

  useEffect(() => {
    isRecordingRef.current = recorderState.isRecording;
    onRecordingStateChange?.(recorderState.isRecording);
  }, [onRecordingStateChange, recorderState.isRecording]);

  // Clean up any active native recording if the component unmounts
  useEffect(() => {
    return () => {
      if (isRecordingRef.current) {
        void audioRecorder.stop().catch(() => {});
        void restorePlaybackAudioMode();
      }
    };
  }, [audioRecorder, restorePlaybackAudioMode]);

  const startRecording = async () => {
    if (disabled) return;
    try {
      const perm = await AudioModule.requestRecordingPermissionsAsync();
      if (!perm.granted) {
        toast.error('Microphone permission is required to record voice notes.');
        return;
      }
      stopActiveChatAudio();
      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });
      await audioRecorder.prepareToRecordAsync();
      audioRecorder.record();
      setStartedAt(Date.now());
    } catch {
      await restorePlaybackAudioMode();
      toast.error('Could not start voice recording.');
    }
  };

  const cancelRecording = async () => {
    if (stoppingRef.current) return;
    stoppingRef.current = true;
    try {
      await audioRecorder.stop();
    } catch {
      // Ignore stop error on cancel
    } finally {
      await restorePlaybackAudioMode();
      stoppingRef.current = false;
    }
  };

  const finishAndSend = useCallback(async () => {
    if (stoppingRef.current) return;
    stoppingRef.current = true;
    try {
      const elapsed = recorderState.durationMillis || Math.max(500, Date.now() - startedAt);
      await audioRecorder.stop();
      const uri = audioRecorder.uri;
      if (!uri) {
        toast.error('Voice recording produced no audio file.');
        return;
      }
      onRecorded({
        uri,
        name: `voice_note_${Date.now()}.m4a`,
        mimeType: 'audio/m4a',
        durationMs: elapsed,
      });
    } catch {
      toast.error('Failed to save voice note.');
    } finally {
      await restorePlaybackAudioMode();
      stoppingRef.current = false;
    }
  }, [audioRecorder, onRecorded, recorderState.durationMillis, restorePlaybackAudioMode, startedAt]);

  // Auto-stop and send if the user hits the 5-minute voice note cap
  useEffect(() => {
    if (recorderState.isRecording && recorderState.durationMillis >= MAX_RECORDING_MS) {
      toast.info('Maximum voice note length (5 minutes) reached.');
      void finishAndSend();
    }
  }, [finishAndSend, recorderState.durationMillis, recorderState.isRecording]);

  if (recorderState.isRecording) {
    return (
      <View
        style={[
          styles.recordingBar,
          {
            backgroundColor: theme.errorSurface,
            borderColor: theme.error,
          },
        ]}>
        <View style={styles.recordingLeft}>
          <View style={[styles.dot, { backgroundColor: theme.error }]} />
          <Text
            style={[
              styles.timerText,
              {
                color: theme.foreground,
                fontFamily: roofiTypography.fontFamily.mono,
              },
            ]}>
            {formatDuration(recorderState.durationMillis)}
          </Text>
          <Text
            style={[
              styles.recordingLabel,
              {
                color: theme.secondary,
                fontFamily: roofiTypography.fontFamily.body,
              },
            ]}>
            Recording voice note…
          </Text>
        </View>

        <View style={styles.recordingActions}>
          <Pressable
            onPress={() => void cancelRecording()}
            accessibilityRole="button"
            accessibilityLabel="Cancel voice note"
            hitSlop={4}
            style={[styles.actionBtn, { backgroundColor: theme.surface }]}>
            <Trash2 size={17} color={theme.error} />
          </Pressable>
          <Pressable
            onPress={() => void finishAndSend()}
            accessibilityRole="button"
            accessibilityLabel="Send voice note"
            hitSlop={4}
            style={[
              styles.actionBtn,
              { backgroundColor: brandPalette.ultramarineBlue },
            ]}>
            <Send size={16} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <Pressable
      disabled={disabled}
      onPress={() => void startRecording()}
      accessibilityRole="button"
      accessibilityLabel="Record voice note"
      hitSlop={6}
      style={({ pressed }) => [
        styles.micButton,
        {
          backgroundColor: theme.surface,
          borderWidth: theme.isDark ? StyleSheet.hairlineWidth : 0,
          borderColor: theme.border,
        },
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}>
      <Mic size={19} color={theme.foreground} strokeWidth={1.9} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  micButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recordingBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: roofiSpacing[3],
    paddingVertical: 6,
    borderRadius: roofiRadii.pill,
    borderWidth: 1,
  },
  recordingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  timerText: {
    fontSize: 13,
    fontWeight: '600',
  },
  recordingLabel: {
    fontSize: 13,
  },
  recordingActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  actionBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.72,
  },
  disabled: {
    opacity: 0.4,
  },
});
