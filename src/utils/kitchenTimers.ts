export interface ParsedStepTimer {
  id: string;
  label: string;
  durationSec: number;
}

function parseNumericToken(token: string): number {
  const normalized = token.replace(',', '.');
  const n = Number.parseFloat(normalized);
  return Number.isFinite(n) ? n : 0;
}

export function formatTimerSeconds(totalSeconds: number): string {
  const clamped = Math.max(0, Math.round(totalSeconds));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;

  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function extractStepTimers(stepText: string, stepIndex: number): ParsedStepTimer[] {
  const regex =
    /(\d+(?:[.,]\d+)?)(?:\s*(?:a|-|y)\s*(\d+(?:[.,]\d+)?))?\s*(horas?|minutos?|min|segundos?|seg)\b/gi;

  const timers: ParsedStepTimer[] = [];
  const seenSeconds = new Set<number>();

  let match: RegExpExecArray | null = regex.exec(stepText);
  while (match !== null) {
    const firstVal = parseNumericToken(match[1]);
    const secondVal = match[2] ? parseNumericToken(match[2]) : null;
    const rawUnit = match[3].toLowerCase();

    if (firstVal > 0) {
      let multiplier = 60;
      let shortUnit = 'min';

      if (rawUnit.startsWith('hora')) {
        multiplier = 3600;
        shortUnit = firstVal === 1 && !secondVal ? 'h' : 'h';
      } else if (rawUnit.startsWith('seg')) {
        multiplier = 1;
        shortUnit = 'seg';
      }

      const durationSec = Math.round(firstVal * multiplier);
      // Avoid tiny duplicate or implausible durations (> 24h)
      if (durationSec >= 5 && durationSec <= 86400 && !seenSeconds.has(durationSec)) {
        seenSeconds.add(durationSec);
        const rangeLabel = secondVal
          ? `${match[1]}–${match[2]} ${shortUnit}`
          : `${match[1]} ${shortUnit}`;
        timers.push({
          id: `step-${stepIndex}-t-${durationSec}`,
          label: rangeLabel,
          durationSec,
        });
      }
    }

    match = regex.exec(stepText);
  }

  return timers;
}
