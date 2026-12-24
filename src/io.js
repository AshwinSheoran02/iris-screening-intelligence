import Excel from "exceljs/dist/exceljs.min.js";
import { jsPDF } from "jspdf";
import { headers, lab, metrics, statuses } from "./model";
import { refs } from "./schema.json";
function csv(s) {
  let a = [],
    r = [],
    v = "",
    q = false;
  for (let i = 0; i <= s.length; i++) {
    let c = s[i] ?? "\n";
    if (c === '"') {
      if (q && s[i + 1] === '"') {
        v += c;
        i++;
      } else q = !q;
    } else if (!q && [",", "\n"].includes(c)) {
      r.push(v.trim());
      v = "";
      if (c === "\n") {
        a.push(r);
        r = [];
      }
    } else v += c;
  }
  if (q) throw Error("Unclosed CSV quote");
  return a;
}
export async function read(f) {
  if (!f || !/[.](xlsx|csv)$/i.test(f.name) || f.size > 25000000)
    throw Error("Choose an XLSX or CSV under 25 MB.");
  let sheets = [];
  if (/csv$/i.test(f.name))
    sheets = [{ title: "CSV", rows: csv(await f.text()) }];
  else {
    let w = new Excel.Workbook();
    await w.xlsx.load(await f.arrayBuffer());
    for (let s of w.worksheets) {
      let rows = [];
      s.eachRow((row) => {
        let a = [];
        row.eachCell((cell, i) => {
          let v = cell.value;
          a[i - 1] =
            v instanceof Date
              ? v.toISOString().slice(0, 10)
              : String(v?.result ?? cell.text ?? "").trim();
        });
        rows.push(a);
      });
      if (rows.length) sheets.push({ title: s.name, rows });
    }
  }
  if (!sheets.length) throw Error("No data found in workbook.");
  return sheets;
}
const norm = (x) =>
  String(x || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
export function mapping(s, fields) {
  if (!s) return { head: [], body: [], map: fields.map(() => -1) };
  let idx = s.rows.findIndex((r) =>
    r.some((v) =>
      [
        "subject",
        "subjectidentifier",
        "participantid",
        "subjectid",
        "patientid",
      ].includes(norm(v)),
    ),
  );
  let head = s.rows[Math.max(idx, 0)],
    body = s.rows
      .slice(Math.max(idx, 0) + 1)
      .filter(
        (r) =>
          r.some(Boolean) &&
          !(r[0] === "XXX" && r.filter(Boolean).length === 1) &&
          !(fields === lab && !r[0] && String(r[3]).includes("10.7")),
      );
  let aliases = {
    0: [
      "subject",
      "subjectidentifier",
      "id",
      "participantid",
      "subjectid",
      "patientid",
    ],
    33: ["status", "screeningstatus", "disposition"],
    36: ["reason", "failurereason"],
    59: ["siteid", "site"],
    5: ["sex", "gender"],
    10: ["consent"],
    19: ["biomarker"],
  };
  return {
    head,
    body,
    map: fields.map((f, i) =>
      head.findIndex(
        (h) => norm(h) === norm(f) || aliases[i]?.includes(norm(h)),
      ),
    ),
  };
}
export function convert(m) {
  return m.body.map((r) => m.map.map((i) => r[i] ?? ""));
}
function save(blob, name) {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export async function book(data, title = "Screening", extra = {}) {
  let w = new Excel.Workbook();
  let sheets = data
    ? {
        "Master Sheet": [headers, ...data.master],
        LABS: [lab, ...data.labs],
        ...refs,
        ...extra,
      }
    : extra;
  for (let [key, rows] of Object.entries(sheets)) {
    let s = w.addWorksheet(key, {
      views: [{ state: "frozen", xSplit: 1, ySplit: 1 }],
    });
    s.addRows(rows);
    s.columns.forEach(
      (c, i) =>
        (c.width = Math.max(18, Math.min(52, String(rows[0][i]).length + 6))),
    );
    s.eachRow((r, i) => {
      r.height = i === 1 ? 52 : 30;
      r.eachCell((c) => {
        c.font = {
          name: "Calibri",
          bold: i === 1,
          color: { argb: i === 1 ? "FFFFFFFF" : "FF121F39" },
        };
        c.alignment = { vertical: "middle", wrapText: true };
        c.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: {
            argb: i === 1 ? "FF182F70" : i % 2 ? "FFF3F6FF" : "FFFFFFFF",
          },
        };
      });
    });
    s.autoFilter = { from: "A1", to: { row: 1, column: rows[0].length } };
  }
  save(new Blob([await w.xlsx.writeBuffer()]), "IRIS_" + title + ".xlsx");
}
export function pdf(a, open, scope, reasons) {
  let doc = new jsPDF(),
    m = metrics(a);
  function line(t, x, y, size = 11, color = "#121f39") {
    doc.setTextColor(color);
    doc.setFontSize(size);
    doc.text(String(t), x, y);
  }
  doc.setFillColor("#182f70");
  doc.rect(0, 0, 210, 66, "F");
  line("I R I S     /     SCREENING INTELLIGENCE", 16, 18, 10, "#a9ceff");
  line("Executive summary", 16, 40, 26, "#ffffff");
  line(scope.slice(0, 85), 16, 54, 11, "#ffffff");
  let entries = [
    ["Screened", a.length],
    ...statuses.map((s, i) => [s, m.counts[i]]),
    ["Success (randomized or enrolled / screened)", m.success],
    ["Screen failure rate", m.failure],
    ["Conversion to randomization", m.conversion],
    ["Median consent to decision (days, n = " + m.durationN + ")", m.median],
    ["Core data completeness", m.quality],
    ["Unresolved issues", open],
    ...reasons
      .slice(0, 3)
      .map(([k, v]) => ["Failure / " + k.slice(0, 45), v.length]),
  ];
  entries.forEach(([k, v], i) => {
    let y = 82 + i * 12;
    doc.setDrawColor("#e4e9f2");
    doc.line(16, y + 4, 194, y + 4);
    line(k, 16, y);
    line(v, 169, y, 12, "#254fda");
  });
  line(
    "Rates use all screened rows. Completeness measures populated core fields.",
    16,
    268,
    9,
  );
  line(
    "Token Tribe    /    NEST 3.0    /    PS02                                     " +
      new Date().toISOString().slice(0, 10),
    16,
    282,
    9,
  );
  doc.save("IRIS_Summary.pdf");
}
