import { Lens, Policy, Briefing, rollup } from "./privacy";
import { Workspace, matches, describe } from "./workspace";
import React, { useState as state, useMemo, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutGrid,
  Users,
  ClipboardCheck,
  ChartNoAxesCombined,
  ShieldCheck,
  Moon,
  Sun,
  Upload,
  Download,
  Building2,
  CalendarDays,
  X,
  Search,
  Settings2,
  ChevronRight,
  Columns3,
  FileSpreadsheet,
  FileText,
  ArrowUpRight,
  Database,
  Trash2,
  ArrowUpDown,
  SlidersHorizontal,
  Check,
  RefreshCw,
} from "lucide-react";
import {
  headers,
  lab,
  labels,
  name,
  metrics,
  statuses,
  groups,
  demo,
  analyze,
  categories,
  completeness,
  pct,
} from "./model";
import { book, pdf, mapping, read, convert } from "./io";
import { Flow, Trend, Quality, Bars, colors } from "./charts";
const pages = ["Overview", "Participants", "Review queue", "Analytics"],
  levels = ["High", "Medium", "Low"],
  req = [4, 5, 10, 13, 19, 60];
const opts = (a) => a.map((v) => <option key={v}>{v}</option>);
function Logo() {
  return (
    <div className="logo">
      <svg viewBox="-20 -20 40 40">
        {Array.from({ length: 10 }, (_, i) => (
          <path
            key={i}
            d="M-3 -6Q-14 -12 -5 -19Q-3 -11 3 -7Z"
            fill="currentColor"
            transform={"rotate(" + i * 36 + ")"}
          />
        ))}
      </svg>
      IRIS
    </div>
  );
}
function App() {
  const [downloads, count] = state(0);
  const log = () => count((n) => n + 1);
  const [data, set] = state(demo),
    [dark, theme] = state(false),
    [page, nav] = state(0),
    [panel, show] = state(""),
    [site, S] = state(""),
    [month, M] = state(""),
    [subset, sub] = state(null),
    [search, Q] = state(""),
    [filter, F] = state(""),
    [severity, V] = state(""),
    [quality, G] = state(""),
    [review, R] = state({}),
    [required, U] = state(req),
    [threshold, T] = state(1.5),
    [prev, P] = state(null),
    [stamp, D] = state(new Date()),
    [busy, B] = state("");
  let { people, issues } = useMemo(
    () => analyze(data, required, threshold),
    [data, required, threshold],
  );
  const [f, setF] = state({});
  const reset = () => {
    setF({});
    S("");
    M("");
    sub(null);
  };
  let a = people.filter(
      (p) =>
        (!site || p.site === site) &&
        (!month || p.month === month) &&
        matches(p, f),
    ),
    scope = new Set(a);
  let scoped = issues.filter((i) =>
      i.p ? scope.has(i.p) : !site && !month && !Object.keys(f).length,
    ),
    done = (i) => review[i.id]?.done,
    open = scoped.filter((i) => !done(i)),
    m = metrics(a);
  let reasons = [
    ...groups(
      a.filter((p) => p.s === 1),
      (p) => p.reason,
    ),
  ].sort((a, b) => b[1].length - a[1].length);
  function go(i, v = "") {
    nav(i);
    show("");
    Q("");
    F("");
    G("");
    V(v);
    sub(null);
    window.scrollTo(0, 0);
  }
  function drill(label, list) {
    go(1);
    sub({ label, list: new Set(list) });
  }
  function load(d) {
    P(d.master.length ? { n: people.length, q: issues.length } : null);
    setF({});
    set(d);
    S("");
    M("");
    R({});
    D(new Date());
    go(0);
  }
  const match = (v) =>
    String(v).toLowerCase().includes(search.trim().toLowerCase());
  let list = a.filter(
    (p) =>
      (!subset || subset.list.has(p)) &&
      (!filter || statuses[p.s] === filter) &&
      (!quality ||
        (quality === "Open issues"
          ? p.issues.some((i) => !done(i))
          : quality === "Incomplete"
            ? completeness([p]) !== "100.0%"
            : !p.issues.length)) &&
      match(p.r.join(" ")),
  );
  let queue = scoped.filter(
    (i) =>
      (!severity || severity === i.level) &&
      (filter === "All states" || !!done(i) === (filter === "Reviewed")) &&
      match([i.p?.r[0] || i.orphan?.[0], i.field, i.source, i.why].join(" ")),
  );
  let active = page === 1 ? list : a,
    desc = [
      data.synthetic ? "Synthetic demo" : "Local session",
      site ? "Site " + site : "All sites",
      month || "All dates",
      Object.keys(f).length
        ? Object.entries(f).map(describe).join(", ")
        : page === 1
          ? "Explorer selection"
          : "Study scope",
    ].join("   /   ");
  let summary = (arr) => [
    ["IRIS · Screening KRIs", "Value"],
    ...statuses.map((k, i) => [k, metrics(arr).counts[i]]),
    ...Object.entries(metrics(arr)).slice(1),
    ...Object.keys(categories).map((k) => [
      k,
      completeness(arr, categories[k]),
    ]),
  ];
  let exceptions = (rows) => [
    ["Subject", "Priority", "Source", "Field", "Finding", "Review", "Notes"],
    ...rows.map((i) => [
      i.p?.r[0] ?? i.orphan?.[0],
      i.level,
      i.source,
      i.field,
      i.why,
      done(i) ? "Reviewed" : "Open",
      review[i.id]?.note || "",
    ]),
  ];
  const exports = [
    [
      "Executive summary",
      "PDF · Current scope",
      () =>
        pdf(
          active,
          page === 1
            ? active.flatMap((p) => p.issues).filter((i) => !done(i)).length
            : open.length,
          desc,
          [
            ...groups(
              active.filter((p) => p.s === 1),
              (p) => p.reason,
            ),
          ].sort((a, b) => b[1].length - a[1].length),
        ),
    ],
    [
      "Participant workbook",
      "XLSX · " + active.length + " screened rows",
      () =>
        book(
          {
            master: active.map((p) => p.r),
            labs: [...new Set(active.flatMap((p) => p.l))],
          },
          "Participants",
          { "Screening KRIs": summary(active) },
        ),
    ],
    [
      "Participant exceptions",
      "XLSX · All findings for selected participants",
      () =>
        book(null, "Exceptions", {
          Exceptions: exceptions(active.flatMap((p) => p.issues)),
        }),
    ],
    [
      "Outstanding issues",
      "XLSX · " +
        (page === 2 ? queue.filter((i) => !done(i)) : open).length +
        " open in " +
        (page === 2 ? "queue" : "study scope"),
      () =>
        book(null, "Outstanding", {
          Outstanding: exceptions(
            page === 2 ? queue.filter((i) => !done(i)) : open,
          ),
        }),
    ],
    [
      "Screening quality",
      "XLSX · Metrics and category coverage",
      () => book(null, "Quality", { "Screening KRIs": summary(active) }),
    ],
    [
      "Synthetic dataset",
      "XLSX · Full demonstration workbook",
      () => {
        let d = demo();
        return book(d, "Synthetic_Dataset", {
          "Screening KRIs": summary(analyze(d, req, 1.5).people),
        });
      },
    ],
  ];
  useEffect(() => {
    document.body.className = dark ? "dark" : "";
  }, [dark]);
  useEffect(() => {
    let fn = (e) => {
      if (panel === "Briefing") return;
      if (e.key === "Escape") show("");
      if (
        e.key === "/" &&
        !panel &&
        document.querySelector("input[type=search]") &&
        e.target.tagName !== "INPUT"
      ) {
        e.preventDefault();
        document.querySelector("input[type=search]").focus();
      }
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [panel]);
  let sites = [...groups(a, (p) => p.site)].sort(),
    months = [...new Set(people.map((p) => p.month))].sort();
  if (panel === "Briefing")
    return (
      <Briefing
        exit={() => show("")}
        log={log}
        summary={rollup(people, issues, done, data.synthetic)}
      />
    );
  return (
    <>
      <header>
        <Logo />
        <nav>
          {pages.map((k, i) => {
            let Icon = [LayoutGrid, Users, ClipboardCheck, ChartNoAxesCombined][
              i
            ];
            return (
              <button
                key={k}
                className={page === i ? "selected" : ""}
                onClick={() => go(i)}
              >
                <Icon />
                {k}
                {i === 2 && !!open.length && <sup>{open.length}</sup>}
              </button>
            );
          })}
        </nav>
        <div className="tools">
          <button
            aria-label="On-device privacy controls"
            className="private"
            onClick={() => show("Privacy")}
          >
            <ShieldCheck />
            <span>On-device only</span>
          </button>
          <button
            aria-label="Toggle theme"
            className="icon"
            onClick={() => theme(!dark)}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
          <button className="solid" onClick={() => show("Import data")}>
            <Upload />
            Import data
          </button>
        </div>
      </header>
      <main>
        <div className="heading">
          <div>
            <div className="eyebrow">
              Screening intelligence{" "}
              <span>
                {data.synthetic
                  ? "Synthetic demo"
                  : people.length
                    ? "Local data"
                    : "Empty workspace"}
              </span>
            </div>
            <h1>
              {
                [
                  <>Screening overview</>,
                  <>
                    Participant <em>explorer</em>
                  </>,
                  <>
                    Review <em>queue</em>
                  </>,
                  <>
                    Screening <em>analytics</em>
                  </>,
                ][page]
              }
            </h1>
          </div>
          <div className="tools">
            <label>
              <Building2 />
              <select
                aria-label="Site"
                value={site}
                onChange={(e) => {
                  S(e.target.value);
                  sub(null);
                }}
              >
                <option value="">All sites</option>
                {[...new Set(people.map((p) => p.site))].sort().map((k) => (
                  <option value={k} key={k}>
                    Site {k}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <CalendarDays />
              <select
                aria-label="Month"
                value={month}
                onChange={(e) => {
                  M(e.target.value);
                  setF(({ range, ...rest }) => rest);
                  sub(null);
                }}
              >
                <option value="">All dates</option>
                {opts(months)}
              </select>
            </label>
            <button className="outline" onClick={() => show("Export reports")}>
              <Download />
              Export
            </button>
          </div>
        </div>
        {prev && (
          <p className="notice">
            Refresh complete · {people.length} screened (previously {prev.n}) ·{" "}
            {issues.length} findings (previously {prev.q})
            <button onClick={() => P(null)}>
              <X />
            </button>
          </p>
        )}
        {!people.length && (
          <section>
            <h2>No participants loaded</h2>
            <button onClick={() => show("Import data")}>
              Import workbook
            </button>{" "}
            ·{" "}
            <button onClick={() => load(demo())}>Restore synthetic demo</button>
          </section>
        )}
        {(Object.keys(f).length > 0 || site || month) && (
          <div className="selection">
            <b>{a.length} screened</b>
            {Object.entries(f).map(([k, v]) => (
              <button
                key={k}
                onClick={() => {
                  let n = { ...f };
                  delete n[k];
                  setF(n);
                  sub(null);
                }}
              >
                {describe([k, v])} <X />
              </button>
            ))}
            <button className="right" onClick={reset}>
              Reset filters
            </button>
          </div>
        )}
        {page === 0 && !!people.length && (
          <>
            <Lens {...{ open, show, go }} />
            <Workspace
              {...{
                people,
                a,
                months,
                site,
                month,
                S,
                f,
                setF,
                drill,
                done,
                show,
                go,
                open,
              }}
            />
          </>
        )}
        {page === 3 && !!people.length && (
          <>
            {" "}
            <div className="grid">
              <Flow {...{ a, m, drill }} />
              <Quality {...{ a, m, go, drill, issues: open }} />
            </div>
            <section className="strip">
              {[
                ["Screened", a.length, () => true],
                ["Conversion", m.conversion, (p) => p.s === 0],
                ...[62, 63].map((i) => {
                  let f = (p) => /^(yes|1|true)$/i.test(p.r[i]);
                  return [
                    name(i),
                    a.every((p) => /^(yes|no|0|1|true|false)$/i.test(p.r[i]))
                      ? pct(a.filter(f).length, a.length)
                      : "—",
                    f,
                  ];
                }),
                ...["Laboratory", "Biomarker"].map((k, i) => [
                  k + " failures",
                  a.filter(
                    (p) =>
                      p.s === 1 &&
                      (new RegExp(i ? "biomarker|molecular" : "lab", "i").test(
                        p.reason,
                      ) ||
                        /^(yes|1|true)$/i.test(p.r[55 + i])),
                  ).length,
                  (p) =>
                    p.s === 1 &&
                    (new RegExp(i ? "biomarker|molecular" : "lab", "i").test(
                      p.reason,
                    ) ||
                      /^(yes|1|true)$/i.test(p.r[55 + i])),
                ]),
              ].map(([k, v, f]) => (
                <button key={k} onClick={() => drill(k, a.filter(f))}>
                  {k}
                  <b>{v}</b>
                </button>
              ))}
            </section>
            <div className="grid lower">
              <Trend {...{ a, drill }} />
              <Bars
                title="Failure reasons"
                rows={reasons}
                total={m.counts[1]}
                drill={drill}
              />
            </div>
            {page === 3 && (
              <div className="grid equal">
                <Bars
                  title="Consent to decision"
                  rows={["0–7 days", "8–14 days", "15–21 days", "22+ days"].map(
                    (k, i) => [
                      k,
                      a.filter(
                        (p) =>
                          p.days !== null &&
                          Math.min(
                            3,
                            Math.max(0, Math.ceil(p.days / 7) - 1),
                          ) === i,
                      ),
                    ],
                  )}
                  total={m.durationN}
                  drill={drill}
                />
                <Bars
                  quality
                  title="Completeness"
                  rows={Object.keys(categories).map((k) => [k, a])}
                  drill={drill}
                />
              </div>
            )}
            <section>
              <h3>
                Site performance{" "}
                <small className="right">{sites.length} sites</small>
              </h3>
              {reasons.length > 0 && (
                <p>
                  {reasons[0][0]} accounts for {reasons[0][1].length} of{" "}
                  {m.counts[1]} screen failures (
                  {pct(reasons[0][1].length, m.counts[1])}).
                </p>
              )}
              <div className="scroll">
                <table>
                  <thead>
                    <tr>
                      {[
                        "Site",
                        "Screened",
                        "Randomized",
                        "Failed",
                        "In screening",
                        "Success",
                        "Median days",
                        "Complete fields",
                        "Open issues",
                      ].map((k) => (
                        <th key={k}>{k}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sites.map(([k, v]) => {
                      let t = metrics(v);
                      return (
                        <tr key={k} onClick={() => drill("Site " + k, v)}>
                          {[
                            k,
                            v.length,
                            ...t.counts.slice(0, 3),
                            t.success,
                            t.median,
                            t.quality,
                            v.flatMap((p) => p.issues).filter((i) => !done(i))
                              .length,
                          ].map((x, i) => (
                            <td key={i}>{x}</td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
        {[1, 2].includes(page) && (
          <section>
            {subset && (
              <button className="tag" onClick={() => sub(null)}>
                {subset.label}
                <X />
              </button>
            )}
            <div className="toolbar">
              <label>
                <Search />
                <input
                  type="search"
                  placeholder="Search records   /"
                  value={search}
                  onChange={(e) => Q(e.target.value)}
                />
              </label>
              <select
                aria-label="Status"
                value={filter}
                onChange={(e) => F(e.target.value)}
              >
                <option value="">{page === 1 ? "All outcomes" : "Open"}</option>
                {opts(page === 1 ? statuses : ["Reviewed", "All states"])}
              </select>
              {page === 1 ? (
                <select
                  aria-label="Quality"
                  value={quality}
                  onChange={(e) => G(e.target.value)}
                >
                  <option value="">All records</option>
                  {opts(["Open issues", "Incomplete", "No findings"])}
                </select>
              ) : (
                <>
                  <select
                    aria-label="Priority"
                    value={severity}
                    onChange={(e) => V(e.target.value)}
                  >
                    <option value="">All priorities</option>
                    {opts(levels)}
                  </select>
                  <button
                    className="outline"
                    onClick={() => show("Validation rules")}
                  >
                    <Settings2 />
                    Rules
                  </button>
                </>
              )}
            </div>
            <Table
              key={page}
              rows={page === 1 ? list : queue}
              {...{ show, done, page }}
            />
          </section>
        )}
        <footer>
          Token Tribe　 /　 Novartis NEST 3.0　 /　 PS02
          <button onClick={() => show("Import data")}>
            <RefreshCw />
            Loaded {stamp.toLocaleString()}
          </button>
        </footer>
      </main>
      {panel && (
        <div
          className="overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) show("");
          }}
        >
          <aside role="dialog">
            <h2>
              {typeof panel === "string"
                ? panel
                : panel.why
                  ? "Issue review"
                  : "Participant detail"}
              <button className="icon right" onClick={() => show("")}>
                <X />
              </button>
            </h2>
            {panel === "Privacy" && (
              <>
                <Policy {...{ people, data, downloads, show }} />
                <p>
                  Closing or reloading resets the session. IRIS keeps no saved
                  copy of imported data or review notes.
                </p>
                <h3>Exports you control</h3>
                <p>
                  Downloaded files remain on your device after clearing. Store
                  them securely and remove them separately. Clear to discard all
                  loaded records, filters and notes.
                </p>
                <button
                  className="danger"
                  onClick={() => show("Clear workspace?")}
                >
                  <Trash2 />
                  Clear workspace
                </button>
              </>
            )}
            {panel === "Clear workspace?" && (
              <>
                <p>This removes the session and all review notes.</p>
                <button
                  className="danger"
                  onClick={() => {
                    U(req);
                    T(1.5);
                    load({ master: [], labs: [] });
                  }}
                >
                  Confirm clear
                </button>
              </>
            )}
            {panel === "Export reports" && (
              <>
                <button className="briefLink" onClick={() => show("Briefing")}>
                  <ShieldCheck />
                  Full-study briefing · No individual rows
                  <ArrowUpRight />
                </button>
                <p>{desc}</p>
                <small>
                  Excel exports can include identifiers and notes. Downloads are
                  unencrypted.
                </small>
                {exports.map(([k, v, f], i) => (
                  <button
                    className="report"
                    disabled={!!busy}
                    key={k}
                    onClick={async () => {
                      B(k);
                      try {
                        log();
                        await f();
                      } catch {
                        alert("Could not generate report.");
                      } finally {
                        B("");
                      }
                    }}
                  >
                    {i ? <FileSpreadsheet /> : <FileText />}
                    <div>
                      {k}
                      <small>{busy === k ? "Preparing…" : v}</small>
                    </div>
                    <Download className="right" />
                  </button>
                ))}
              </>
            )}
            {panel === "Import data" && (
              <Import {...{ load, required, threshold }} />
            )}
            {panel === "Validation rules" && (
              <Rules
                {...{ required, threshold }}
                apply={(u, t) => {
                  U(u);
                  T(t);
                  R({});
                  go(2);
                }}
              />
            )}
            {panel.why ? (
              <Review
                i={panel}
                value={review[panel.id]}
                save={(v) => {
                  R({ ...review, [panel.id]: v });
                  show("");
                }}
                show={show}
              />
            ) : (
              panel.r && <Detail p={panel} show={show} done={done} />
            )}
          </aside>
        </div>
      )}
    </>
  );
}
function Table({ page, rows, show, done }) {
  let [cols, C] = state([0, 59, 33, 4, 5, 60, 19, 54, 99]),
    [sort, S] = state([]),
    [num, N] = state(0),
    [compact, D] = state(false),
    [edit, E] = state(false);
  let q = page === 2,
    keys = q
      ? ["Priority", "Subject", "Finding", "Field", "Source", "State"]
      : cols;
  let get = (p, k) =>
    q
      ? {
          Priority: p.level,
          Subject: p.p?.r[0] ?? p.orphan?.[0],
          Finding: p.why,
          Field: p.field,
          Source: p.source,
          State: done(p) ? "Reviewed" : "Open",
        }[k]
      : k === 99
        ? p.issues.filter((i) => !done(i)).length
        : k === 54
          ? p.days
          : k === 33
            ? statuses[p.s]
            : p.r[k];
  let sorted = rows.slice().sort((a, b) => {
    for (let [k, d] of sort) {
      let v = String(get(a, k) ?? "").localeCompare(
        String(get(b, k) ?? ""),
        "en",
        { numeric: true },
      );
      if (v) return v * d;
    }
    return 0;
  });
  let n = Math.min(num, Math.max(0, Math.ceil(rows.length / 25) - 1));
  return (
    <>
      <div className="toolbar">
        <b>
          {rows.length} {q ? "issues" : "participants"}
        </b>
        <small>Shift-click to add a sort</small>
        <button className="right" onClick={() => D(!compact)}>
          <SlidersHorizontal />
          {compact ? "Comfortable" : "Compact"}
        </button>
        {!q && (
          <button onClick={() => E(!edit)}>
            <Columns3 />
            Columns
          </button>
        )}
      </div>
      {edit && (
        <div className="checks">
          {[...Object.keys(labels).map(Number), 99].map((k) => (
            <label key={k}>
              <input
                type="checkbox"
                disabled={!k}
                checked={cols.includes(k)}
                onChange={() =>
                  C(
                    cols.includes(k)
                      ? cols.filter((x) => x !== k)
                      : [...cols, k],
                  )
                }
              />
              {k === 99 ? "Open" : name(k)}
            </label>
          ))}
        </div>
      )}
      <div className="scroll">
        <table className={compact ? "compact" : ""}>
          <thead>
            <tr>
              {keys.map((k) => {
                let dir = sort.find((x) => x[0] === k)?.[1];
                return (
                  <th key={k}>
                    <button
                      onClick={(e) => {
                        S([
                          ...(e.shiftKey ? sort.filter((x) => x[0] !== k) : []),
                          [k, dir === 1 ? -1 : 1],
                        ]);
                        N(0);
                      }}
                    >
                      {q ? k : k === 99 ? "Open" : name(k)}
                      {dir ? dir === 1 ? "↑" : "↓" : <ArrowUpDown />}
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {sorted.slice(n * 25, n * 25 + 25).map((p, i) => (
              <tr
                key={i}
                tabIndex="0"
                onKeyDown={(e) => e.key === "Enter" && show(p)}
                onClick={() => show(p)}
              >
                {keys.map((k) => (
                  <td key={k}>
                    {k === 33 || k === "Priority" ? (
                      <span className="status">
                        <i
                          style={{
                            background: q
                              ? ["#ed674b", "#eeac4a", "#77a9ec"][
                                  levels.indexOf(p.level)
                                ]
                              : colors[p.s],
                          }}
                        />
                        {get(p, k)}
                      </span>
                    ) : get(p, k) === 0 ? (
                      "0"
                    ) : (
                      get(p, k) || "—"
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!rows.length ? (
        <p>No matching records. Try changing the filters.</p>
      ) : (
        <div className="toolbar">
          Page {n + 1} of {Math.ceil(rows.length / 25)}
          <button className="right" disabled={!n} onClick={() => N(n - 1)}>
            Previous
          </button>
          <button
            disabled={(n + 1) * 25 >= rows.length}
            onClick={() => N(n + 1)}
          >
            Next
          </button>
        </div>
      )}
    </>
  );
}
function Detail({ p, show, done }) {
  let r = p.r;
  return (
    <>
      <div className="banner">
        <small>
          Site {p.site} · Master Sheet · record {p.index + 1}
        </small>
        <h2>{r[0] || "Missing ID"}</h2>
        {statuses[p.s]} · {p.days ?? "—"} days
      </div>
      <h3>Screening timeline</h3>
      <div className="timeline">
        {[60, 64, 61].map((i) => (
          <div key={i}>
            <small>{name(i)}</small>
            {r[i] || "—"}
          </div>
        ))}
      </div>
      <h3>Findings · {p.issues.length}</h3>
      {p.issues.map((i) => (
        <button className="report" key={i.id} onClick={() => show(i)}>
          {i.why} · {done(i) ? "Reviewed" : i.level}
          <ChevronRight className="right" />
        </button>
      ))}
      {[
        ["Demographics & consent", 4, 13],
        ["Screening & allocation", 33, 39],
        ["Disease characteristics", 13, 23],
        ["Medical history", 23, 33],
        ["Inclusion observations", 39, 47],
        ["Exclusion observations", 47, 54],
        ["Screening phases", 1, 4],
        ["Indicators", 54, 64],
      ].map(([k, l, h], j) => (
        <details key={k} open={!j}>
          <summary>{k}</summary>
          {j >= 4 && j <= 5 && (
            <p>Example criteria only. Values show recorded observations.</p>
          )}
          {headers.slice(l, h).map((v, i) => (
            <div className="pair" key={v}>
              {v}
              <b>{r[l + i] || "—"}</b>
            </div>
          ))}
        </details>
      ))}
      <details open>
        <summary>LABS · {p.l.length} matches</summary>
        {p.l.map((a, j) => (
          <div key={j}>
            {lab.map((k, i) => (
              <div key={k} className="pair">
                {k}
                <b>{a[i] || "—"}</b>
              </div>
            ))}
          </div>
        ))}
      </details>
    </>
  );
}
function Review({ i, value, save, show }) {
  let [note, A] = state(value?.note || "");
  return (
    <>
      <div className="banner">
        {i.level} priority · {i.source}
        <h2>{i.why}</h2>
        {i.field} · {i.p?.r[0] || i.orphan?.[0] || "Missing ID"}
      </div>
      <p>
        {i.level === "Low"
          ? "Outside the cohort interquartile fences. Verify units and source values. This is not a clinical determination."
          : i.source === "LABS"
            ? "Check the vendor identifier, visit, transfer date and panel against the master record."
            : "Verify " +
              i.field +
              " against the source CRF and applicable protocol. Correct discrepancies upstream and refresh."}
      </p>
      {i.p ? (
        <button className="outline" onClick={() => show(i.p)}>
          View participant <ArrowUpRight />
        </button>
      ) : (
        i.orphan.map((v, j) => (
          <p key={j}>
            {lab[j]} · {v}
          </p>
        ))
      )}
      <h3>Review notes</h3>
      <textarea
        value={note}
        onChange={(e) => A(e.target.value)}
        placeholder="Record follow-up for this session…"
      />
      <div className="toolbar">
        <button className="outline" onClick={() => save({ ...value, note })}>
          Save notes
        </button>
        <button
          className="solid"
          onClick={() => save({ done: !value?.done, note })}
        >
          {value?.done ? "Reopen" : "Mark reviewed"}
        </button>
      </div>
    </>
  );
}
function Rules({ required, threshold, apply }) {
  let [u, A] = state(required),
    [t, B] = state(threshold);
  return (
    <>
      <p>
        Require these fields in addition to ID, disposition, failure reason for
        failures and arms for randomized participants.
      </p>
      <div className="checks">
        {[4, 5, 6, 7, 10, 13, 15, 19, 23, 59, 60, 64].map((i) => (
          <label key={i}>
            <input
              type="checkbox"
              checked={u.includes(i)}
              onChange={() =>
                A(u.includes(i) ? u.filter((v) => v !== i) : [...u, i])
              }
            />
            {name(i)}
          </label>
        ))}
      </div>
      <h3>Lab outlier fence</h3>
      <select value={t} onChange={(e) => B(+e.target.value)}>
        {[1.5, 2, 3].map((x) => (
          <option key={x} value={x}>
            {x} × IQR
          </option>
        ))}
      </select>
      <p>
        Applying rules clears review notes and states. Completeness always
        measures the same core fields.
      </p>
      <button className="solid" onClick={() => apply(u, t)}>
        Apply and reset reviews
      </button>
    </>
  );
}
function Import({ load, required, threshold }) {
  let [sheets, H] = state([]),
    [m, A] = state(),
    [l, B] = state(),
    [msg, W] = state("");
  async function file(f) {
    W("Reading locally…");
    H([]);
    A(null);
    try {
      let s = await read(f);
      H(s);
      A(mapping(s.find((x) => /master/i.test(x.title)) || s[0], headers));
      B(
        mapping(
          s.find((x) => /^labs$/i.test(x.title)),
          lab,
        ),
      );
      W("");
    } catch {
      W(
        "Cannot read file. Choose a non-empty, unencrypted XLSX or CSV under 25 MB.",
      );
    }
  }
  let d = m ? { master: convert(m), labs: convert(l) } : null,
    check = d && analyze(d, required, threshold),
    ok = d && d.master.some((r) => r[0]) && m.map[33] >= 0;
  return (
    <>
      <p>
        Your data stays on this device. Refresh weekly in line with LSH
        availability and the vendor DTS transfer schedule.
      </p>
      <label
        className="drop"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          file(e.dataTransfer.files[0]);
        }}
      >
        <Upload />
        Drop a workbook or browse<small>XLSX or CSV · Local processing</small>
        <input
          hidden
          type="file"
          accept=".xlsx,.csv"
          onChange={(e) => file(e.target.files[0])}
        />
      </label>
      {msg && <p>{msg}</p>}
      {d && (
        <>
          <h3>Detected sheets</h3>
          {[
            [m, A, headers, "Master Sheet"],
            [l, B, lab, "LABS"],
          ].map(([v, set, fields, k]) => (
            <div key={k}>
              {k}{" "}
              <select
                aria-label={k}
                value={sheets.find((s) => s.rows.includes(v.head))?.title || ""}
                onChange={(e) =>
                  set(
                    mapping(
                      sheets.find((s) => s.title === e.target.value),
                      fields,
                    ),
                  )
                }
              >
                <option value="">None</option>
                {opts(sheets.map((s) => s.title))}
              </select>
              <details>
                <summary>
                  Map columns · {v.map.filter((x) => x < 0).length} absent
                </summary>
                {fields.map((f, i) => (
                  <div className="pair" key={i}>
                    {fields === lab ? f : name(i)}
                    <select
                      value={v.map[i]}
                      onChange={(e) =>
                        set({
                          ...v,
                          map: v.map.map((x, j) =>
                            j === i ? +e.target.value : x,
                          ),
                        })
                      }
                    >
                      <option value={-1}>Unmapped</option>
                      {v.head.map((h, j) => (
                        <option key={j} value={j}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </details>
            </div>
          ))}
          <h3>
            Preview · {d.master.length} rows · {d.labs.length} lab records
          </h3>
          {d.master.slice(0, 4).map((r, i) => (
            <div className="pair" key={i}>
              {r[0] || "—"}
              <b>{r[33] || "—"}</b>
            </div>
          ))}
          <p>
            {check.issues.length} findings ·{" "}
            {check.issues.filter((i) => i.why.startsWith("Duplicate")).length}{" "}
            duplicate rows · {check.issues.filter((i) => i.orphan).length}{" "}
            unmatched labs
          </p>
          <p>
            {ok
              ? "Import replaces all records and review notes."
              : "Map Subject and Status and supply at least one participant ID."}
          </p>
          <button disabled={!ok} className="solid" onClick={() => load(d)}>
            Import snapshot
          </button>
        </>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
