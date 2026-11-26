import { createElement, useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import { ASSISTANT_MASCOT_RIV_BASE64 } from '@/components/ui/assistant-mascot-riv';
import type { MascotState } from '@/components/ui/SrcMascot';

interface RiveMascotCanvasProps {
  state: MascotState;
  size: number;
  animated: boolean;
  onReady: () => void;
  onError: () => void;
}

function buildRiveHtml(initialState: MascotState, animated: boolean): string {
  const initialShowHand =
    initialState === 'guide' ||
    initialState === 'success' ||
    initialState === 'loading';
  const initialFireWave =
    initialState === 'guide' || initialState === 'success';

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; user-select: none; -webkit-user-select: none; }
    html, body { width: 100%; height: 100%; overflow: hidden; background: transparent !important; touch-action: none; }
    canvas { width: 100%; height: 100%; display: block; background: transparent !important; }
  </style>
</head>
<body>
  <canvas id="rive-canvas"></canvas>
  <script src="https://unpkg.com/@rive-app/webgl2@2.35.0/rive.js" onerror="notifyError()"></script>
  <script>
    function postToHost(payload) {
      var msg = JSON.stringify(payload);
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(msg);
      } else if (window.parent && window.parent !== window) {
        window.parent.postMessage(msg, '*');
      }
    }
    function notifyError() {
      postToHost({ type: 'rive_error' });
    }

    var riveInstance = null;
    var showHandInput = null;
    var handShakeTrigger = null;
    var pulseTimer = null;

    function applyMascotState(nextState) {
      if (pulseTimer) {
        clearInterval(pulseTimer);
        pulseTimer = null;
      }
      if (!riveInstance) return;
      var shouldShowHand = nextState === 'guide' || nextState === 'success' || nextState === 'loading';
      if (showHandInput) {
        showHandInput.value = shouldShowHand;
      }
      if ((nextState === 'guide' || nextState === 'success') && handShakeTrigger) {
        setTimeout(function() {
          if (handShakeTrigger) handShakeTrigger.fire();
        }, 180);
      }
      if (nextState === 'loading' && handShakeTrigger) {
        pulseTimer = setInterval(function() {
          if (handShakeTrigger) handShakeTrigger.fire();
        }, 2200);
      }
    }

    function applyMascotAnimated(isAnim) {
      if (!riveInstance) return;
      if (isAnim) {
        riveInstance.play();
      } else {
        riveInstance.pause();
      }
    }

    window.__setMascotState = applyMascotState;
    window.__setMascotAnimated = applyMascotAnimated;

    window.addEventListener('message', function(ev) {
      try {
        var data = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data;
        if (data && data.type === 'set_state') {
          applyMascotState(data.state);
        } else if (data && data.type === 'set_animated') {
          applyMascotAnimated(Boolean(data.animated));
        }
      } catch (e) {}
    });

    (function init() {
      try {
        if (typeof rive === 'undefined' || !rive.Rive) {
          notifyError();
          return;
        }
        var b64 = "${ASSISTANT_MASCOT_RIV_BASE64}";
        var bin = atob(b64);
        var bytes = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) {
          bytes[i] = bin.charCodeAt(i);
        }

        var canvas = document.getElementById('rive-canvas');
        riveInstance = new rive.Rive({
          buffer: bytes.buffer,
          canvas: canvas,
          artboard: 'Artboard',
          stateMachines: 'State Machine 1',
          autoplay: ${animated ? 'true' : 'false'},
          layout: new rive.Layout({
            fit: rive.Fit.Contain,
            alignment: rive.Alignment.Center,
          }),
          onLoad: function() {
            riveInstance.resizeDrawingSurfaceToCanvas();
            var inputs = riveInstance.stateMachineInputs('State Machine 1') || [];
            for (var j = 0; j < inputs.length; j++) {
              if (inputs[j].name === 'showHand') showHandInput = inputs[j];
              if (inputs[j].name === 'handShake') handShakeTrigger = inputs[j];
            }
            if (showHandInput) showHandInput.value = ${initialShowHand ? 'true' : 'false'};
            if (${initialFireWave ? 'true' : 'false'} && handShakeTrigger) {
              setTimeout(function() {
                if (handShakeTrigger) handShakeTrigger.fire();
              }, 220);
            }
            applyMascotState("${initialState}");
            postToHost({ type: 'rive_ready' });
          },
          onLoadError: function() {
            notifyError();
          }
        });

        window.addEventListener('resize', function() {
          if (riveInstance) riveInstance.resizeDrawingSurfaceToCanvas();
        });

        canvas.addEventListener('pointerdown', function() {
          if (showHandInput && !showHandInput.value) {
            showHandInput.value = true;
          }
          if (handShakeTrigger) {
            handShakeTrigger.fire();
          }
        });
      } catch (err) {
        notifyError();
      }
    })();
  </script>
</body>
</html>`;
}

export function RiveMascotCanvas({
  state,
  size,
  animated,
  onReady,
  onError,
}: RiveMascotCanvasProps) {
  const webViewRef = useRef<{ injectJavaScript: (script: string) => void } | null>(
    null,
  );
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  // Build HTML once per mount; subsequent state/animated changes are pushed via JS injection/postMessage
  const [html] = useState(() => buildRiveHtml(state, animated));

  useEffect(() => {
    if (Platform.OS === 'web') {
      try {
        iframeRef.current?.contentWindow?.postMessage(
          JSON.stringify({ type: 'set_state', state }),
          '*',
        );
      } catch {
        // Ignore cross-frame timing errors before load
      }
      return;
    }

    webViewRef.current?.injectJavaScript(
      `if (window.__setMascotState) { window.__setMascotState(${JSON.stringify(state)}); } true;`,
    );
  }, [state]);

  useEffect(() => {
    if (Platform.OS === 'web') {
      try {
        iframeRef.current?.contentWindow?.postMessage(
          JSON.stringify({ type: 'set_animated', animated }),
          '*',
        );
      } catch {
        // Ignore cross-frame timing errors before load
      }
      return;
    }

    webViewRef.current?.injectJavaScript(
      `if (window.__setMascotAnimated) { window.__setMascotAnimated(${animated ? 'true' : 'false'}); } true;`,
    );
  }, [animated]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const listener = (ev: MessageEvent) => {
      try {
        const parsed =
          typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data;
        if (parsed?.type === 'rive_ready') onReady();
        if (parsed?.type === 'rive_error') onError();
      } catch {
        // Ignore unrelated window messages
      }
    };
    window.addEventListener('message', listener);
    return () => window.removeEventListener('message', listener);
  }, [onError, onReady]);

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const parsed = JSON.parse(event.nativeEvent.data) as { type?: string };
      if (parsed.type === 'rive_ready') onReady();
      if (parsed.type === 'rive_error') onError();
    } catch {
      // Ignore malformed messages
    }
  };

  if (Platform.OS === 'web') {
    return (
      <View style={{ width: size, height: size, overflow: 'hidden' }}>
        {createElement('iframe', {
          ref: iframeRef,
          srcDoc: html,
          title: 'KsTU SRC Assistant Mascot',
          style: {
            width: size,
            height: size,
            border: 'none',
            background: 'transparent',
            overflow: 'hidden',
          },
        })}
      </View>
    );
  }

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <WebView
        ref={(instance) => {
          webViewRef.current = instance;
        }}
        originWhitelist={['*']}
        source={{ html, baseUrl: 'https://src-kstu.com' }}
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
        nestedScrollEnabled={false}
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
        javaScriptEnabled
        domStorageEnabled
        allowsInlineMediaPlayback
        onMessage={handleMessage}
        onError={onError}
        onHttpError={onError}
        containerStyle={styles.transparent}
        style={styles.transparent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    overflow: 'hidden',
    backgroundColor: 'transparent',
  },
  transparent: {
    backgroundColor: 'transparent',
  },
});
