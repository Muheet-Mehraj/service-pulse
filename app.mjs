import { stats } from "./metrics.mjs";
const $ = (id) => document.getElementById(id);
const service = $("service"),
  start = $("start"),
  end = $("end"),
  result = $("result");
const number = (n) => n.toLocaleString("en-US");
const pct = (n) => n.toFixed(2) + "%";
const fields = { rate: "Error rate", requests: "Requests", errors: "Errors" };
let rows = [],
  dates = [],
  metric = "rate";
const daily = (data, days, key) =>
  days.map((day) => {
    const batch = data.filter((r) => r.date === day);
    return batch.length ? stats(batch)[key] : null;
  });

function chart(values, color, days = null) {
  const big = !!days,
    width = big ? Math.max(210, result.clientWidth - 115) : 100;
  const height = big ? 146 : 24,
    left = big ? 60 : 0;
  const max = Math.max(...values, 0.001) * 1.08;
  const points = values.map((v, i) => [
    left + width * (values.length === 1 ? 0.5 : i / (values.length - 1)),
    height * (1 - v / max) + 6,
  ]);
  let svg = "",
    path = "";
  if (big)
    for (let i = 0; i <= 4; i++) {
      const y = 6 + (height * i) / 4,
        v = max * (1 - i / 4);
      const label =
        metric === "rate"
          ? pct(v)
          : Intl.NumberFormat("en", { notation: "compact" }).format(v);
      svg +=
        '<text x="0" y="' +
        (y + 4) +
        '">' +
        label +
        '</text><path stroke="#e5e7f1" stroke-dasharray="4 4" d="M' +
        left +
        " " +
        y +
        "h" +
        width +
        '"/>';
    }
  values.forEach((v, i) => {
    const [x, y] = points[i];
    if (big && i % Math.ceil(values.length / Math.floor(width / 65)) === 0)
      svg +=
        '<text text-anchor="middle" x="' +
        x +
        '" y="178">Oct ' +
        Number(days[i].slice(-2)) +
        "</text>";
    if (v === null) return;
    path += (values[i - 1] == null ? "M" : "L") + x + " " + y;
    if (big || (values[i - 1] == null && values[i + 1] == null))
      svg +=
        '<circle cx="' +
        x +
        '" cy="' +
        y +
        '" r="3.5" fill="' +
        color +
        '">' +
        (big ? "<title>" + days[i] + " · " +
          (metric === "rate" ? pct(v) : number(v)) + "</title>" : "") +
        "</circle>";
  });
  return (
    "<svg " +
    (big ? 'id="plot"' : 'aria-hidden="true"') +
    ' viewBox="-3 0 ' +
    (width + left + (big ? 24 : 6)) +
    " " +
    (big ? 186 : 34) +
    '" fill="#626b82" font-size="12">' +
    svg +
    '<path d="' +
    path +
    '" fill="none" stroke="' +
    color +
    '" stroke-linejoin="round" stroke-width="' +
    (big ? 3 : 2) +
    '"/></svg>'
  );
}

function alertFor(groups, days) {
  if (days.length < 14) return "";
  const changes = groups
    .map(({ name, data }) => {
      const week = (d) => data.filter((r) => d.includes(r.date));
      const a = week(days.slice(-14, -7)),
        b = week(days.slice(-7));
      if (a.length !== 7 || b.length !== 7) return null;
      const before = stats(a).rate,
        after = stats(b).rate;
      return { name, before, after, change: after - before };
    })
    .filter((x) => x && x.change >= 0.5)
    .sort((a, b) => b.change - a.change);
  if (!changes.length) return "";
  const { name, before, after } = changes[0];
  return (
    "<aside><b>↗ &nbsp; " +
    name +
    " needs attention</b> Error rate rose from " +
    pct(before) +
    " to " +
    pct(after) +
    " over the last 7 days vs. the prior 7." +
    (!service.value
      ? '<button data-name="' + name + '">Inspect service →</button>'
      : "") +
    "</aside>"
  );
}

function render() {
  const days = dates.includes(start.value) && dates.includes(end.value)
    ? dates.filter((d) => d >= start.value && d <= end.value)
    : [];
  const data = rows.filter(
    (r) =>
      days.includes(r.date) && (!service.value || r.service === service.value),
  );
  const groups = [...new Set(data.map((r) => r.service))]
    .map((name) => {
      const subset = data.filter((r) => r.service === name);
      return { name, data: subset, ...stats(subset) };
    })
    .sort((a, b) => b.rate - a.rate);
  const total = stats(data);
  const cards = ["requests", "errors", "rate"]
    .map(
      (key, i) =>
        '<div class="card">' +
        chart(daily(data, days, key), ["#5043ed", "#e36542", "#008b87"][i]) +
        fields[key] +
        "<strong>" +
        (key === "rate" && total.rate != null
          ? pct(total.rate)
          : number(total[key] ?? 0)) +
        "</strong></div>",
    )
    .join("");
  result.innerHTML = !days.length
    ? "<p>Select a valid date range in October 1–30, 2026.</p>"
    : !data.length
      ? "<p>No observations for this selection.</p>"
      : '<div class="cards">' +
        cards +
        "</div>" +
        (days.includes("2026-10-19") && (!service.value || service.value === "web-gateway")
          ? '<div class="coverage">Partial totals · Web-gateway data is missing for Oct 19.</div>'
          : "") +
        alertFor(groups, days) +
        '<section><div class="row"><h2>Daily trend</h2><select id="metric" aria-label="Chart metric">' +
        Object.entries(fields)
          .map(([k, v]) => '<option value="' + k + '">' + v + "</option>")
          .join("") +
        "</select></div>" +
        chart(daily(data, days, metric), "#5145ea", days) +
        "</section>";
  if ($("metric")) {
    $("metric").value = metric;
    $("metric").onchange = (e) => {
      metric = e.target.value;
      render();
      $("metric").focus();
    };
  }
  function breakdown() {
    const shown = groups.filter((g) =>
      g.name.includes($("query").value.trim().toLowerCase()),
    );
    document.querySelector("tbody").innerHTML =
      shown
        .map(
          (g) =>
            '<tr><td><button data-name="' +
            g.name +
            '">' +
            g.name +
            "</button><td>" +
            g.data.length +
            "/" +
            days.length +
            "<td>" +
            number(g.requests) +
            "<td>" +
            number(g.errors) +
            "<td>" +
            pct(g.rate) +
            "<td>" +
            chart(daily(g.data, days, "rate"), "#5145ea"),
        )
        .join("") || '<tr><td colspan="6">No matching services</td>';
  }
  $("query").oninput = breakdown;
  breakdown();
}
try {
  rows = await (await fetch("./api/usage")).json();
  dates = [...new Set(rows.map((r) => r.date))].sort();
  for (const name of [...new Set(rows.map((r) => r.service))].sort())
    service.add(new Option(name, name));
  for (const input of [start, end]) {
    input.min = dates[0];
    input.max = dates.at(-1);
    input.defaultValue = input === start ? input.min : input.max;
  }
  document.querySelector("form").onchange = () => {
    $("query").value = "";
    render();
  };
  document.querySelector("form").onreset = () => {
    metric = "rate";
    $("query").value = "";
    setTimeout(render);
  };
  document.onclick = (e) => {
    if (e.target.dataset.name) {
      service.value = e.target.dataset.name;
      $("query").value = "";
      render();
      window.scrollTo(0, 0);
    }
  };
  window.onresize = render;
  render();
} catch (error) {
  result.textContent = "Unable to load usage. Reload to retry.";
  console.error(error);
}
