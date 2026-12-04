// log.js — the ship's discovery log: timestamped entries the crew keeps.
// The log is drawn on screen, so every discovery is visible in screenshots.
export function createDiscoveryLog() {
  return { entries: [] };
}

export function addLogEntry(log, missionClock, text) {
  log.entries.push({ time: missionClock, text });
  if (log.entries.length > 40) log.entries.shift();
}

export function recentLogEntries(log, count) {
  return log.entries.slice(-count);
}

export function formatMissionClock(minutes) {
  const total = 360 + Math.floor(minutes);
  const hours = Math.floor(total / 60) % 24;
  const mins = total % 60;
  return `SOL 1 ${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}
