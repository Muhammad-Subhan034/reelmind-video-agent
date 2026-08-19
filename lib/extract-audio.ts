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

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
    recorder.onerror = () => reject(new Error("Recording the audio track failed."));

    const onTimeUpdate = () => {
      if (onProgress && videoEl.duration) onProgress(videoEl.currentTime / videoEl.duration);
    };
    const onEnded = () => {
      recorder.stop();
      videoEl.removeEventListener("timeupdate", onTimeUpdate);
      videoEl.removeEventListener("ended", onEnded);
    };

    videoEl.addEventListener("timeupdate", onTimeUpdate);
    videoEl.addEventListener("ended", onEnded);

    videoEl.currentTime = 0;
    videoEl.volume = 0; // silent during extraction — captureStream taps the track, not the speaker output
    recorder.start();
    videoEl.play().catch((err) => reject(err instanceof Error ? err : new Error(String(err))));
  });
}
