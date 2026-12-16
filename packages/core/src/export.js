function timestamp(seconds) {
  const value = Math.max(0, Number(seconds) || 0);
  const hours = Math.floor(value / 3600);
  const minutes = Math.floor((value % 3600) / 60);
  const wholeSeconds = Math.floor(value % 60);
  const millis = Math.floor((value - Math.floor(value)) * 1000);
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(wholeSeconds).padStart(2, "0")},${String(millis).padStart(3, "0")}`;
}

function segmentTimes(segment) {
  return {
    start: segment.start ?? segment.startTime ?? 0,
    end: segment.end ?? segment.endTime ?? segment.start ?? segment.startTime ?? 0,
  };
}

export function segmentsToSrt(segments = []) {
  return segments.map((segment, index) => {
    const { start, end } = segmentTimes(segment);
    return `${index + 1}\n${timestamp(start)} --> ${timestamp(end)}\n${segment.text ?? ""}`;
  }).join("\n\n");
}

export function segmentsToTxt(segments = []) {
  return segments.map((segment) => String(segment.text ?? segment)).join("\n");
}

export function segmentsToMarkdown(segments = []) {
  return segments.map((segment) => {
    const { start, end } = segmentTimes(segment);
    const startLabel = timestamp(start).replace(",", ".");
    const endLabel = timestamp(end).replace(",", ".");
    return `- **${startLabel} – ${endLabel}** ${String(segment.text ?? "").replace(/\n/gu, " ")}`;
  }).join("\n");
}

export function segmentsToVtt(segments = []) {
  const cues = segments.map((segment) => {
    const { start, end } = segmentTimes(segment);
    return `${timestamp(start).replace(",", ".")} --> ${timestamp(end).replace(",", ".")}\n${segment.text ?? ""}`;
  });
  return `WEBVTT\n\n${cues.join("\n\n")}`;
}
