/**
 * Extracts a video's audio track entirely in the browser via captureStream() +
 * MediaRecorder — no server-side ffmpeg needed. This genuinely requires playing
 * the video through in real time (captureStream is a live tap, not random-access),
 * so extraction takes as long as the clip itself; a progress callback reports
 * playback position so the UI can show it honestly rather than pretending it's instant.
 */
type CaptureStreamElement = HTMLVideoElement & {
  captureStream?: () => MediaStream;
  mozCaptureStream?: () => MediaStream;
};

export function extractAudioFromVideo(
  videoEl: HTMLVideoElement,
  onProgress?: (fraction: number) => void
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const el = videoEl as CaptureStreamElement;
    const captureStream = el.captureStream?.bind(el) ?? el.mozCaptureStream?.bind(el);

    if (!captureStream) {
      reject(new Error("This browser doesn't support captureStream() — try Chrome or Edge."));
      return;
    }

    const stream = captureStream();
    const audioTracks = stream.getAudioTracks();
    if (audioTracks.length === 0) {
      reject(new Error("This video has no audio track to transcribe."));
      return;
    }

    const audioStream = new MediaStream(audioTracks);
    const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
      ? "audio/webm;codecs=opus"
      : "audio/webm";
    const recorder = new MediaRecorder(audioStream, { mimeType });
    const chunks: Blob[] = [];
    let finished = false;

    const cleanup = () => {
      videoEl.removeEventListener("timeupdate", onTimeUpdate);
      videoEl.removeEventListener("ended", onEnded);
      videoEl.removeEventListener("pause", onPause);
      videoEl.controls = true;
    };

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    recorder.onstop = () => {
      cleanup();
      resolve(new Blob(chunks, { type: mimeType }));
    };
    recorder.onerror = () => {
      cleanup();
      reject(new Error("Recording the audio track failed."));
    };

    const onTimeUpdate = () => {
      if (onProgress && videoEl.duration) onProgress(videoEl.currentTime / videoEl.duration);
    };
    const onEnded = () => {
      if (finished) return;
      finished = true;
      recorder.stop();
    };
    // captureStream() is a live tap — the moment playback pauses, no new
    // audio reaches the recorder, so extraction just stalls silently
    // (looks "stuck" with no explanation). A pause here is never useful —
    // there's nothing to preview mid-capture — so treat it as accidental
    // (a stray click, spacebar, or the browser's own focus/visibility
    // handling) and resume immediately rather than leaving the user
    // guessing why progress stopped moving.
    const onPause = () => {
      if (finished || videoEl.ended) return;
      videoEl.play().catch(() => {
        // If autoplay is genuinely blocked here, onended/timeupdate simply
        // stop firing and the caller's own failsafe/timeout takes over —
        // no need to reject immediately since the user may just resume it.
      });
    };

    videoEl.addEventListener("timeupdate", onTimeUpdate);
    videoEl.addEventListener("ended", onEnded);
    videoEl.addEventListener("pause", onPause);
    // Disabling native controls during extraction removes the obvious way
    // to trigger the stall in the first place (no visible pause button);
    // restored in cleanup() either way.
    videoEl.controls = false;

    videoEl.currentTime = 0;
    videoEl.volume = 0; // silent during extraction — captureStream taps the track, not the speaker output
    recorder.start();
    videoEl.play().catch((err) => {
      cleanup();
      reject(err instanceof Error ? err : new Error(String(err)));
    });
  });
}
