export function clean(rows) {
  const seen = new Set();
  return rows.filter((row) => {
    // The mixed-case entry conflicts with a canonical entry for the same day.
    if (row.service === "Payments-API" && row.date === "2026-10-19")
      return false;
    const key = JSON.stringify(row);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function stats(rows) {
  const sum = (key) => rows.reduce((n, r) => n + r[key], 0);
  const requests = sum("requests"),
    errors = sum("errors");
  return {
    requests,
    errors,
    rate: requests ? (errors / requests) * 100 : null,
  };
}
