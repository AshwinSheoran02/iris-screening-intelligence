import schema from "./schema.json";
export const headers = [
    ...schema.master,
    "Site",
    "Consent date",
    "Decision date",
    "Rescreened",
    "Protocol deviation",
    "Screening date",
  ],
  lab = schema.labs;
export const statuses = [
  "Randomized",
  "Screen failed",
  "In screening",
  "Enrolled",
  "Unknown",
];
export const labels = {
  0: "Subject",
  4: "Age",
  5: "Sex",
  10: "Consent",
  19: "Biomarker",
  33: "Status",
  34: "IRT arm",
  35: "EDC arm",
  36: "Failure reason",
  54: "Days",
  59: "Site",
  60: "Consent date",
  61: "Decision date",
  62: "Rescreened",
  63: "Deviation",
  64: "Screening date",
};
export const name = (i) => labels[i] || headers[i];
export function demo() {
  let seed = 400,
    rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    pick = (a) => a[Math.floor(rand() * a.length)],
    date = (n) => new Date(Date.UTC(2026, 0, 1 + n)).toISOString().slice(0, 10);
  let master = [],
    labs = [];
  [42, 56, 49, 75, 62, 85, 72, 94, 81, 107, 125].forEach((count, m) => {
    for (let j = 0; j < count; j++) {
      let site = 101 + Math.floor(rand() * 8),
        id = site + "-" + String(master.length + 1).padStart(4, "0"),
        start =
          Math.floor((Date.UTC(2026, m, 1) - Date.UTC(2026, 0, 1)) / 86400000) +
          Math.floor(rand() * 27),
        days = 7 + Math.floor(rand() * 18),
        s =
          start + days > 333 ? 2 : rand() < 0.17 + (site - 101) * 0.027 ? 1 : 0,
        arm = s ? "" : pick(["A", "B"]),
        age = 30 + Math.floor(rand() * 49),
        height = 154 + Math.floor(rand() * 35),
        weight = 51 + Math.floor(rand() * 43);
      let r = [
        id,
        "Complete",
        s === 2 ? "Ongoing" : "Complete",
        "Recorded",
        age,
        pick(["Female", "Male"]),
        height,
        weight,
        +(weight / (height / 100) ** 2).toFixed(1),
        "Not collected",
        rand() < 0.009 ? "" : "Yes",
        "Yes",
        "Yes",
        "NSCLC",
        pick(["Squamous", "Non-squamous"]),
        pick(["III", "IV"]),
        pick(["6 months", "12 months"]),
        "Progressive",
        "Yes",
        rand() < 0.028
          ? ""
          : pick(["EGFR positive", "ALK positive", "Wild type"]),
        "Yes",
        "Active",
        "None reported",
        pick(["Appendectomy", "None reported", "Hypertension"]),
        ...Array(9).fill("No"),
        statuses[s],
        arm,
        arm && rand() < 0.018 ? (arm === "A" ? "B" : "A") : arm,
        s === 1 && rand() > 0.035
          ? pick([
              "Biomarker",
              "Biomarker",
              "Biomarker",
              "Biomarker",
              "Laboratory",
              "Laboratory",
              "Laboratory",
              "Disease stage",
              "Disease stage",
              "Consent withdrawn",
              "Other criteria",
            ])
          : "",
        "Demo protocol",
        "Recorded",
        ...Array(15).fill(s === 2 ? "Pending" : "Reviewed"),
        s === 2 ? "" : days,
        "",
        "",
        "",
        "",
        String(site),
        date(start),
        s === 2 ? "" : date(start + days),
        rand() < 0.045 ? "Yes" : "No",
        rand() < 0.025 ? "Yes" : "No",
        date(start),
      ];
      master.push(r);
      if (rand() > 0.024)
        labs.push([
          id,
          r[33],
          arm,
          ...[6, 4, 247, 138, 13, 21, 22, 40, 93].map((v, i) =>
            rand() < 0.005
              ? ""
              : +(
                  v *
                  (0.76 + 0.48 * rand()) *
                  (i === 5 && rand() < 0.006 ? 4 : 1)
                ).toFixed(1),
          ),
        ]);
    }
  });
  return { master, labs, synthetic: true };
}
export const pct = (a, b) => (b ? ((100 * a) / b).toFixed(1) + "%" : "—");
export const valid = (d) =>
  /^\d{4}-\d\d-\d\d$/.test(d) &&
  isFinite(Date.parse(d)) &&
  new Date(d).toISOString().startsWith(d);
export const groups = (rows, key) => Map.groupBy(rows, key);
export const categories = {
  Identity: [0, 59, 33],
  Demographics: [4, 5, 6, 7],
  Consent: [10, 60],
  Disease: [13, 15, 19],
  "Medical history": [23],
  Laboratory: lab.slice(3).map((_, i) => i + 103),
};
export function completeness(rows, cols = Object.values(categories).flat()) {
  return pct(
    rows.reduce(
      (n, p) =>
        n +
        cols.filter((i) =>
          String(i >= 100 ? (p.l[0]?.[i - 100] ?? "") : (p.r[i] ?? "")).trim(),
        ).length,
      0,
    ),
    rows.length * cols.length,
  );
}
export function status(v) {
  return /^(randomi[sz]ed|rand)$/i.test(v)
    ? 0
    : /^(screen(ing)? fail(ed|ure)?|sf|failed)$/i.test(v)
      ? 1
      : /^(in screening|screening|ongoing|pending|in progress)$/i.test(v)
        ? 2
        : /^enrolled$/i.test(v)
          ? 3
          : 4;
}
export function analyze({ master, labs }, required, threshold) {
  const byID = groups(labs, (r) => r[0]),
    ids = groups(master, (r) => r[0]),
    issues = [];
  const bounds = lab.map((_, i) => {
    let a = labs
        .map((r) => r[i])
        .filter((v) => String(v).trim() && isFinite(v))
        .map(Number)
        .sort((a, b) => a - b),
      q = a[Math.floor(a.length / 4)],
      u = a[Math.floor(0.75 * a.length)],
      d = (u - q) * threshold;
    return a.length >= 12 && d ? [q - d, u + d] : null;
  });
  let people = master.map((r, index) => {
    let l = r[0] ? byID.get(r[0]) || [] : [],
      s = status(r[33]),
      days =
        valid(r[60]) && valid(r[61])
          ? (Date.parse(r[61]) - Date.parse(r[60])) / 86400000
          : r[54] !== "" && r[54] != null
            ? Number(r[54])
            : NaN;
    let p = {
      r,
      l,
      index,
      s,
      days: days >= 0 && isFinite(days) && s !== 2 ? days : null,
      issues: [],
      month: valid(r[64] || r[60]) ? (r[64] || r[60]).slice(0, 7) : "Undated",
      site: r[59] || "Unassigned",
      reason:
        r[36] ||
        (/^(yes|1|true)$/i.test(r[55])
          ? "Laboratory"
          : /^(yes|1|true)$/i.test(r[56])
            ? "Biomarker"
            : "Unrecorded"),
    };
    function flag(field, why, level = "High", source = "Master Sheet") {
      let item = {
        p,
        field,
        why,
        level,
        source,
        id: index + "-" + p.issues.length,
      };
      issues.push(item);
      p.issues.push(item);
    }
    for (let i of new Set([
      0,
      33,
      ...required,
      ...(s === 1 ? [36] : []),
      ...(s === 0 ? [34, 35] : []),
    ]))
      if (!String(r[i] ?? "").trim())
        flag(
          name(i),
          "Missing " + name(i).toLowerCase(),
          [0, 10, 33, 36].includes(i) ? "High" : "Medium",
        );
    if (r[0] && ids.get(r[0]).length > 1)
      flag("Subject", "Duplicate ID · ambiguous lab match");
    if (s === 4 && r[33]) flag("Status", "Unrecognized disposition");
    if (r[10] && /^(no|false|n)$/i.test(r[10]))
      flag("Consent", "Consent recorded as negative");
    if ((r[34] && r[35] && r[34] !== r[35]) || (s === 1 && (r[34] || r[35])))
      flag("Treatment arm", "Conflicting allocation");
    for (let i of [60, 61, 64])
      if (r[i] && !valid(r[i])) flag(name(i), "Expected YYYY-MM-DD");
    if (
      days < 0 ||
      (valid(r[64]) && (r[64] < r[60] || (r[61] && r[64] > r[61]))) ||
      (s === 2 && r[61]) ||
      (r[54] && Number(r[54]) !== days)
    )
      flag("Timeline", "Inconsistent dates or duration");
    for (let i of [4, 6, 7])
      if (r[i] !== "" && r[i] != null && (!isFinite(r[i]) || +r[i] <= 0))
        flag(name(i), "Expected positive number");
    let labFlag = (f, w, v = "Medium") => flag(f, w, v, "LABS");
    if (!l.length) labFlag("Panel", "No matching lab record");
    if (l.length > 1) labFlag("Subject", "Multiple lab records · verify visit");
    for (let a of l) {
      if (
        (a[1] && status(a[1]) !== s) ||
        (a[2] && [r[34], r[35]].some((x) => x && x !== a[2]))
      )
        labFlag("Status / arm", "Source disagreement", "High");
      let missing = [];
      lab.forEach((f, i) => {
        if (i < 3) return;
        let v = a[i],
          b = bounds[i];
        if (!String(v ?? "").trim()) missing.push(f);
        else if (!isFinite(v)) labFlag(f, "Non-numeric result");
        else if (b && (v < b[0] || v > b[1]))
          labFlag(f, "Statistical outlier · " + threshold + " × IQR", "Low");
      });
      if (missing.length) labFlag(missing.join(", "), "Incomplete lab panel");
    }
    return p;
  });
  labs.forEach((a, i) => {
    if (!a[0] || !ids.has(a[0]))
      issues.push({
        id: "lab" + i,
        source: "LABS",
        field: "Subject",
        why: "Unmatched laboratory ID",
        level: "High",
        orphan: a,
      });
  });
  return {
    people,
    issues: issues.sort(
      (a, b) =>
        ["High", "Medium", "Low"].indexOf(a.level) -
        ["High", "Medium", "Low"].indexOf(b.level),
    ),
  };
}
export function metrics(a) {
  let counts = statuses.map((_, i) => a.filter((p) => p.s === i).length),
    d = a
      .map((p) => p.days)
      .filter((x) => x != null)
      .sort((x, y) => x - y),
    n = a.length;
  return {
    counts,
    median: d.length
      ? (d[Math.floor(d.length / 2)] + d[Math.floor((d.length - 1) / 2)]) / 2
      : "—",
    durationN: d.length,
    success: pct(counts[0] + counts[3], n),
    failure: pct(counts[1], n),
    conversion: pct(counts[0], n),
    quality: completeness(a),
  };
}
