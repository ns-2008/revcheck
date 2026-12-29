import type { AudioStreamBuffer } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';

/**
 * Live microphone samples in a browser. expo-audio has no web version of its
 * audio stream, so this offers the same three functions using Web Audio.
 */
const CHUNK = 4096;
/** Runs on the browser's audio thread: collects samples and hands them over in chunks. */
const WORKLET = `registerProcessor('revcheck-mic', class extends AudioWorkletProcessor {
  constructor() { super(); this.chunk = new Float32Array(${CHUNK}); this.used = 0; }
  process([input]) {
    const samples = input && input[0];
    if (samples) for (let i = 0; i < samples.length; i++) {
      this.chunk[this.used++] = samples[i];
      if (this.used === ${CHUNK}) {
        this.port.postMessage(this.chunk.buffer, [this.chunk.buffer]);
        this.chunk = new Float32Array(${CHUNK});
        this.used = 0;
      }
    }
    return true;
  }
});`;

/** Granted by requestMicrophone and used by the next start, so the browser asks only once. */
let granted: MediaStream | null = null;
const release = (media: MediaStream | null) => media?.getTracks().forEach((track) => track.stop());

export async function requestMicrophone(): Promise<boolean> {
  // Some browsers inside other apps, and pages without https, offer no microphone at all.
  if (!navigator.mediaDevices?.getUserMedia || typeof AudioWorkletNode === 'undefined') {
    throw new Error('This browser does not offer a microphone. Open the page in Safari or Chrome.');
  }
  try {
    release(granted);
    granted = await navigator.mediaDevices.getUserMedia({
      // Made for voices: these would remove or reshape the engine sound being measured.
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 },
    });
    return true;
  } catch (e) {
    granted = null;
    if (e instanceof DOMException && e.name === 'NotFoundError') throw new Error('No microphone was found on this device.');
    if (e instanceof DOMException && e.name === 'NotAllowedError') return false;
    throw new Error('The microphone could not be started. Another app may be using it.');
  }
}

/** Browsers have no audio session to set up. */
export async function setAudioModeAsync(_mode: { allowsRecording?: boolean; playsInSilentMode?: boolean }): Promise<void> {}

class BrowserStream {
  private context: AudioContext | null = null;
  private media: MediaStream | null = null;
  private onBuffer: (buffer: AudioStreamBuffer) => void = () => {};

  listen(onBuffer: (buffer: AudioStreamBuffer) => void) {
    this.onBuffer = onBuffer;
  }

  async start() {
    this.stop();
    const media = granted;
    granted = null;
    if (!media) throw new Error('The microphone is not ready. Try again.');
    this.media = media;
    const context = new AudioContext();
    this.context = context;
    const url = URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' }));
    try {
      await context.audioWorklet.addModule(url);
      await context.resume();
    } finally {
      URL.revokeObjectURL(url);
    }
    // Stopped while it was still starting.
    if (this.context !== context) return;
    const node = new AudioWorkletNode(context, 'revcheck-mic', { numberOfOutputs: 1 });
    node.port.onmessage = (e: MessageEvent<ArrayBuffer>) => {
      if (this.context !== context) return;
      this.onBuffer({ data: e.data, sampleRate: context.sampleRate, channels: 1, timestamp: context.currentTime });
    };
    // Connected to the speakers so the browser keeps it running; it outputs silence.
    context.createMediaStreamSource(media).connect(node).connect(context.destination);
  }

  stop() {
    release(this.media);
    this.media = null;
    void this.context?.close().catch(() => {});
    this.context = null;
  }
}

export function useAudioStream({ onBuffer }: { sampleRate?: number; channels?: number; encoding?: string; onBuffer?: (buffer: AudioStreamBuffer) => void }) {
  const [stream] = useState(() => new BrowserStream());
  const latest = useRef(onBuffer);
  useEffect(() => {
    latest.current = onBuffer;
  });
  useEffect(() => {
    stream.listen((buffer) => latest.current?.(buffer));
    return () => {
      stream.stop();
      release(granted);
      granted = null;
    };
  }, [stream]);
  return { stream };
}
