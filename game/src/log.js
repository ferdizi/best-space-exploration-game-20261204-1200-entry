// NULLWIND CARTOGRAPHER v2 — the discovery log.
// One job: every find, in order, newest last, capped so the panel fits.

export function makeLog() {
  return { entries: [] };
}

export function addLog(log, text) {
  log.entries.push(text);
  if (log.entries.length > 9) log.entries.shift();
}
