import {
  AudioModule,
  RecordingPresets,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { Mic, Send, Trash2 } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { brandPalette, roofiRadii, roofiSpacing, roofiTypography } from '@/constants/theme';
import { toast } from '@/lib/toast';
import { useTheme } from '@/theme/useTheme';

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

  useEffect(() => {
    onRecordingStateChange?.(recorderState.isRecording);
  }, [onRecordingStateChange, recorderState.isRecording]);

  const startRecording = async () => {
    if (disabled) return;
    try {
      const perm = await AudioModule.requestRecordingPermissionsAsync();
      if (!perm.granted) {
        toast.error('Microphone permission is required to record voice notes.');
        return;
      }
      await audioRecorder.prepareToRecordAsync();
      audioRecorder.record();
      setStartedAt(Date.now());
    } catch {
      toast.error('Could not start voice recording.');
    }
  };

  const cancelRecording = async () => {
    try {
      await audioRecorder.stop();
    } catch {
      // Ignore stop error on cancel
    }
  };

  const finishAndSend = async () => {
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
    }
  };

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
            accessibilityLabel="Cancel voice note"
            style={[styles.actionBtn, { backgroundColor: theme.surface }]}>
            <Trash2 size={17} color={theme.error} />
          </Pressable>
          <Pressable
            onPress={() => void finishAndSend()}
            accessibilityLabel="Send voice note"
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
      accessibilityLabel="Record voice note"
      style={({ pressed }) => [
        styles.micButton,
        { backgroundColor: theme.surfaceSubtle },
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
    gap: 6,
  },
  actionBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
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
