import React, { useState } from "react";
import {
  metrics,
  groups,
  pct,
  statuses,
  completeness,
  categories,
} from "./model";
import {
  ArrowUpRight,
  RotateCcw,
  X,
  MousePointer2,
  ChevronRight,
  ChartNoAxesColumn,
  ChartArea,
} from "lucide-react";
const ink = ["#4567ed", "#ff8356", "#16b9a1", "#9373de", "#9ca8bb"];
const warm = ["#f36539", "#ff9057", "#ffbb70", "#edc392", "#b49784", "#988b86"];
const short = (k) =>
  k === "Undated"
    ? "N/A"
    : new Date(k + "-01T12:00").toLocaleString("en", { month: "short" });
const gap = (p, k) => completeness([p], categories[k]) !== "100.0%";
export function matches(p, f, omit = "") {
  return Object.entries(f).every(
    ([k, v]) =>
      k === omit ||
      (k === "range"
        ? p.month >= v[0] && p.month <= v[1]
        : k === "reason"
          ? p.s === 1 && p.reason === v
          : k === "duration"
            ? p.days != null && p.days >= v[0] && p.days < v[1]
            : k === "missing"
              ? gap(p, v)
              : k === "status"
                ? statuses[p.s] === v
                : true),
  );
}
export function describe([k, v]) {
  return k === "range"
    ? v[0] === v[1]
      ? v[0]
      : v.join(" – ")
    : k === "duration"
      ? v[0] + (isFinite(v[1]) ? "–" + (v[1] - 1) : "+") + " days"
      : k === "missing"
        ? "Missing · " + v
        : k === "reason"
          ? "Failure · " + v
          : v;
}
function curve(points) {
  return points
    .map(([x, y], i) => {
      if (!i) return "M" + x + " " + y;
      const [px, py] = points[i - 1],
        mid = (px + x) / 2;
      return "C" + mid + " " + py + " " + mid + " " + y + " " + x + " " + y;
    })
    .join(" ");
}
function Stream({ focus, base, a, months, pick, f, drill }) {
  const [share, setShare] = useState(false),
    [bars, setBars] = useState(false),
    [hover, H] = useState(null),
    [start, D] = useState(null);
  const buckets = groups(base, (p) => p.month),
    data = months.map((k) => buckets.get(k) || []),
    m = metrics(a);
  const counts = data.map((v) => metrics(v).counts);
  const max = share
    ? 100
    : Math.ceil(Math.max(1, ...data.map((v) => v.length)) / 20) * 20;
  const step = 636 / months.length,
    x = (j) => 42 + (j + 0.5) * step;
  const ids = statuses
    .map((_, i) => i)
    .filter((i) => i < 3 || counts.some((v) => v[i]));
  const tick = (j) =>
    months.length > 12
      ? short(months[j]) + " ’" + months[j].slice(2, 4)
      : short(months[j]);
  const pos = (e) => {
    let b = e.currentTarget.getBoundingClientRect();
    return Math.max(
      0,
      Math.min(
        months.length - 1,
        Math.floor((((e.clientX - b.left) * 690) / b.width - 42) / step),
      ),
    );
  };
  const range =
    start != null
      ? [
          months[Math.min(start, hover ?? start)],
          months[Math.max(start, hover ?? start)],
        ]
      : f.range;
  const high = hover != null && data[hover] ? hover : null;
  const y = (i, j) =>
    194 -
    (174 * counts[j].slice(0, i + 1).reduce((s, n) => s + n, 0)) /
      (share ? data[j].length || 1 : max);
  return (
    <section className="river">
      <div className="row">
        <h3>Screening activity</h3>
        <div className="switch right">
          <button aria-pressed={!share} onClick={() => setShare(false)}>
            Count
          </button>
          <button aria-pressed={share} onClick={() => setShare(true)}>
            Share
          </button>
        </div>
        <button
          className="icon"
          disabled={months.length < 2}
          aria-label="Switch chart type"
          onClick={() => setBars(!bars)}
        >
          {bars ? <ChartArea /> : <ChartNoAxesColumn />}
        </button>
      </div>
      <div className="totals">
        <button onClick={() => drill("Selected cohort", a)}>
          <small>
            Screened <ArrowUpRight />
          </small>
          <strong>{a.length}</strong>
        </button>
        {ids.map((i) => (
          <button
            key={i}
            aria-pressed={f.status === statuses[i]}
            onClick={() => pick("status", statuses[i])}
          >
            <small>
              <i style={{ background: ink[i] }} />
              {statuses[i]}
            </small>
            <strong>
              {m.counts[i]} <em>{pct(m.counts[i], a.length)}</em>
            </strong>
          </button>
        ))}
      </div>
      <div className="plot">
        <svg
          aria-label="Drag across months to filter"
          viewBox="0 0 690 225"
          preserveAspectRatio="none"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            D(pos(e));
            H(pos(e));
          }}
          onPointerMove={(e) => {
            H(pos(e));
            focus(months[pos(e)]);
          }}
          onPointerCancel={() => {
            D(null);
            H(null);
            focus(null);
          }}
          onPointerUp={(e) => {
            if (start != null) {
              let j = pos(e);
              pick("range", [
                months[Math.min(start, j)],
                months[Math.max(start, j)],
              ]);
            }
            D(null);
            H(null);
            focus(null);
          }}
          onPointerLeave={() => {
            focus(null);
            if (start == null) H(null);
          }}
        >
          {[0, 1, 2, 3, 4].map((j) => (
            <g key={j}>
              <text x="0" y={24 + 43.5 * j}>
                {(max * (4 - j)) / 4}
                {share ? "%" : ""}
              </text>
              <path
                stroke="var(--line)"
                strokeDasharray="3 4"
                d={"M42 " + (20 + 43.5 * j) + "h636"}
              />
            </g>
          ))}
          {ids.map((i) => {
            let edge = (n) => data.map((_, j) => [x(j), y(n, j)]),
              top = edge(i),
              bottom = edge(i - 1),
              path =
                curve(top) +
                " " +
                curve(bottom.slice().reverse()).replace("M", "L") +
                "Z";
            return (
              <g key={i}>
                <defs>
                  <linearGradient id={"area" + i} x2="0" y2="1">
                    <stop stopColor={ink[i]} stopOpacity=".98" />
                    <stop offset="1" stopColor={ink[i]} stopOpacity=".26" />
                  </linearGradient>
                </defs>
                {bars || months.length === 1 ? (
                  data.map((v, j) => (
                    <rect
                      key={j}
                      fill={"url(#area" + i + ")"}
                      x={x(j) - Math.min(50, step * 0.35)}
                      width={Math.min(100, step * 0.7)}
                      rx="3"
                      y={y(i, j)}
                      height={Math.max(0, y(i - 1, j) - y(i, j))}
                    />
                  ))
                ) : (
                  <>
                    <path fill={"url(#area" + i + ")"} d={path} />
                    {Array.from({ length: 16 }, (_, t) => (
                      <path
                        key={t}
                        d={curve(
                          top.map(([u, v], j) => [
                            u,
                            v + ((bottom[j][1] - v) * t) / 16,
                          ]),
                        )}
                        fill="none"
                        stroke={ink[i]}
                        strokeWidth={t ? ".65" : "2"}
                        opacity={t ? ".5" : "1"}
                      />
                    ))}
                    {top.map(
                      ([u, v], j) =>
                        counts[j][i] > 0 && (
                          <circle
                            key={j}
                            cx={u}
                            cy={v}
                            r={high === j ? 5 : 3}
                            fill={ink[i]}
                            stroke="var(--panel)"
                            strokeWidth="1.5"
                          />
                        ),
                    )}
                  </>
                )}
              </g>
            );
          })}
          {months.map((k, j) => (
            <g key={k}>
              {range && (k < range[0] || k > range[1]) && (
                <rect
                  x={x(j) - step / 2}
                  y="10"
                  width={step}
                  height="190"
                  fill="var(--panel)"
                  opacity=".78"
                />
              )}
              {j % Math.ceil(months.length / 12) === 0 && (
                <text x={x(j)} y="216" textAnchor="middle">
                  {tick(j)}
                </text>
              )}
            </g>
          ))}
          {high != null && (
            <path
              d={"M" + x(high) + " 8v190"}
              stroke="var(--ink)"
              strokeDasharray="3 3"
            />
          )}
        </svg>
        {high != null && (
          <div
            className="float"
            style={{ left: Math.min(70, x(high) / 6.9 + 1) + "%" }}
          >
            <b>
              {months[high]} · {data[high].length} screened
            </b>
            {ids.map((i) => (
              <div key={i}>
                {statuses[i]}　{counts[high][i]}
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="row hint">
        <MousePointer2 />
        Drag across months to filter{" "}
        <button
          className="right"
          onClick={() => pick("range", null)}
          disabled={!f.range}
        >
          {range
            ? describe(["range", range])
            : months[0] + " – " + months.at(-1)}{" "}
          {f.range && <X />}
        </button>
      </div>
    </section>
  );
}
function Wheel({ focus, base, pick, f }) {
  let fails = base.filter((p) => p.s === 1),
    rows = [...groups(fails, (p) => p.reason)].sort(
      (a, b) => b[1].length - a[1].length,
    );
  let [h, H] = useState(null),
    key = h ?? f.reason,
    active = rows.find(([k]) => k === key),
    offset = 0;
  return (
    <section className="wheel">
      <div className="row">
        <h3>Failure breakdown{focus ? " · " + short(focus) : ""}</h3>
        <small className="right">{pct(fails.length, base.length)} failed</small>
      </div>
      <div className="ring">
        <svg viewBox="-106 -106 212 212">
          <circle r="86" fill="none" stroke="var(--line)" strokeWidth="21" />
          {rows.map(([k, v], i) => {
            let len = (100 * v.length) / fails.length,
              before = offset;
            offset += len;
            return (
              <circle
                key={k}
                transform="rotate(-90)"
                fill="none"
                r="86"
                pathLength="100"
                stroke={warm[i % 6]}
                strokeWidth={key === k ? 32 : 24}
                opacity={key && k !== key ? 0.45 : 1}
                strokeDasharray={Math.max(len * 0.8, len - 0.45) + " 100"}
                strokeDashoffset={-before}
                onPointerEnter={() => H(k)}
                onPointerLeave={() => H(null)}
                onClick={() => pick("reason", k)}
              />
            );
          })}
        </svg>
        <div>
          <strong>{active ? active[1].length : fails.length}</strong>
          <small>
            {active
              ? pct(active[1].length, fails.length) + " of failures"
              : "Screen failures"}
          </small>
        </div>
      </div>
      <div className="causes">
        {rows.length ? (
          rows.map(([k, v], i) => (
            <button
              key={k}
              aria-pressed={key === k}
              onPointerEnter={() => H(k)}
              onPointerLeave={() => H(null)}
              onClick={() => pick("reason", k)}
            >
              <i style={{ background: warm[i % 6] }} />
              {k}
              <b className="right">{v.length}</b>
              <small>{pct(v.length, fails.length)}</small>
            </button>
          ))
        ) : (
          <p>No failures in this cohort.</p>
        )}
      </div>
    </section>
  );
}
function Matrix({ focus, site, f, rows, months, S, pick }) {
  let [mode, setMode] = useState("Volume"),
    [tip, H] = useState("");
  let cells = [...groups(rows, (p) => p.site)]
    .sort()
    .map(([k, v]) => [k, groups(v, (p) => p.month)]);
  let max = Math.max(
    1,
    ...cells.flatMap(([, g]) => [...g.values()].map((v) => v.length)),
  );
  return (
    <section className="matrix">
      <div className="row">
        <h3>Site activity</h3>
        <select
          className="right"
          value={mode}
          onChange={(e) => setMode(e.target.value)}
        >
          <option>Volume</option>
          <option>Failure rate</option>
          <option value="Open issues">With issues %</option>
        </select>
      </div>
      <div className="mapscroll">
        <div
          className="matrixgrid"
          style={{
            gridTemplateColumns:
              "55px repeat(" + months.length + ",minmax(21px,1fr))",
          }}
        >
          <span />
          {months.map((k) => (
            <button key={k} title={k} onClick={() => pick("range", [k, k])}>
              {short(k).slice(0, 1)}
            </button>
          ))}
          {cells.map(([k, g]) => (
            <React.Fragment key={k}>
              <button title={"Site " + k} onClick={() => S(k)}>
                {k}
              </button>
              {months.map((d) => {
                let v = g.get(d) || [],
                  n =
                    mode === "Volume"
                      ? v.length
                      : mode === "Failure rate"
                        ? v.filter((p) => p.s === 1).length
                        : v.filter((p) => p.unresolved).length;
                let label =
                  k +
                  " · " +
                  d +
                  " · " +
                  (mode === "Volume"
                    ? n + " screened"
                    : pct(n, v.length) +
                      (mode === "Failure rate" ? " failed" : " with issues"));
                return (
                  <button
                    key={d}
                    disabled={!v.length}
                    aria-label={label}
                    onPointerEnter={() => H(label)}
                    onPointerLeave={() => H("")}
                    onFocus={() => H(label)}
                    onBlur={() => H("")}
                    onClick={() => {
                      S(k);
                      pick("range", [d, d], true);
                    }}
                    style={{
                      opacity: (
                        focus
                          ? d !== focus
                          : (site && k !== site) ||
                            (f.range && (d < f.range[0] || d > f.range[1]))
                      )
                        ? 0.24
                        : 1,
                      background: v.length
                        ? "color-mix(in srgb," +
                          (mode === "Volume" ? "#4269ee" : "#fa7648") +
                          " " +
                          (7 +
                            (93 * n) / (mode === "Volume" ? max : v.length)) +
                          "%,var(--bg))"
                        : "var(--bg)",
                    }}
                  />
                );
              })}
            </React.Fragment>
          ))}
        </div>
      </div>
      <small>{tip || "Select a cell to isolate a site and month."}</small>
    </section>
  );
}
function Histogram({ focus, base, pick, f }) {
  const [step, T] = useState(2),
    [h, H] = useState(null),
    m = metrics(base);
  let last = Math.min(
    28,
    Math.floor(Math.max(0, ...base.map((p) => p.days || 0)) / step),
  );
  let bins = Array.from({ length: last + 1 }, (_, i) =>
    base.filter(
      (p) =>
        p.days != null &&
        p.days >= i * step &&
        (i === 28 || p.days < (i + 1) * step),
    ),
  );
  let max = Math.max(1, ...bins.map((v) => v.length));
  return (
    <section>
      <div className="row">
        <h3>Time to decision{focus ? " · " + short(focus) : ""}</h3>
        <select
          className="right"
          value={step}
          onChange={(e) => {
            T(+e.target.value);
            pick("duration", null);
          }}
        >
          {[1, 2, 5, 7].map((x) => (
            <option key={x} value={x}>
              {x}d bins
            </option>
          ))}
        </select>
      </div>
      <div className="bigstat">
        {m.median} <small>days · median</small>
      </div>
      <div className="hist">
        {bins.map((v, j) => (
          <button
            key={j}
            disabled={!v.length}
            onPointerEnter={() => H(j)}
            onPointerLeave={() => H(null)}
            aria-pressed={f.duration?.[0] === j * step}
            aria-label={j * step + " days · " + v.length}
            onClick={() =>
              pick("duration", [j * step, j === 28 ? Infinity : (j + 1) * step])
            }
          >
            <div style={{ height: (80 * v.length) / max + "%" }} />
            <small>
              {j % Math.ceil(bins.length / 12) === 0 ? j * step : ""}
            </small>
          </button>
        ))}
      </div>
      <small>
        {h != null && bins[h]
          ? h * step +
            (h === 28 ? "+" : step === 1 ? "" : "–" + ((h + 1) * step - 1)) +
            " days · " +
            bins[h].length +
            " participants"
          : m.durationN + " records with duration"}
      </small>
    </section>
  );
}
export function Workspace({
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
}) {
  const [focus, highlight] = useState(null);
  function pick(k, v, force = false) {
    let next = { ...f };
    if (v == null || (!force && JSON.stringify(v) === JSON.stringify(f[k])))
      delete next[k];
    else {
      next[k] = v;
      if (k === "status") delete next.reason;
      if (k === "reason") delete next.status;
    }
    setF(next);
  }
  let rows = people.filter((p) => !month || p.month === month),
    base = rows.filter((p) => !site || p.site === site),
    timeline = month ? [month] : months;
  let scope = (k) => base.filter((p) => matches(p, f, k)),
    m = metrics(a);
  return (
    <div className="lab">
      <div className="board">
        <Stream
          focus={highlight}
          {...{ a, pick, f, drill }}
          months={timeline}
          base={scope("range")}
        />
        <Wheel
          focus={focus}
          {...{ pick, f }}
          base={scope("reason").filter((p) => !focus || p.month === focus)}
        />
      </div>
      <div className="tri">
        <Matrix
          site={site}
          f={f}
          focus={focus}
          rows={rows
            .filter((p) => matches(p, f, "range"))
            .map((p) => ({ ...p, unresolved: p.issues.some((i) => !done(i)) }))}
          months={timeline}
          {...{ S, pick }}
        />
        <Histogram
          focus={focus}
          {...{ pick, f }}
          base={scope("duration").filter((p) => !focus || p.month === focus)}
        />
        <section>
          <div className="row">
            <h3>Data completeness</h3>
            <button className="right" onClick={() => go(2)}>
              {open.length} open <ArrowUpRight />
            </button>
          </div>
          <div className="bigstat">
            {m.quality} <small>core fields filled</small>
          </div>
          {Object.entries(categories).map(([k, c]) => {
            let v = scope("missing"),
              q = completeness(v, c);
            return (
              <button
                key={k}
                disabled={!v.some((p) => gap(p, k)) && f.missing !== k}
                className="meter"
                aria-pressed={f.missing === k}
                title={
                  "Filter incomplete " +
                  k +
                  " · " +
                  v.filter((p) => gap(p, k)).length +
                  " rows"
                }
                onClick={() => pick("missing", k)}
              >
                {k}
                <span>
                  <i style={{ width: q === "—" ? 0 : q }} />
                </span>
                {q}
              </button>
            );
          })}
        </section>
      </div>
      <section className="records">
        <div className="row">
          <h3>Matching participants · {a.length}</h3>
          <button className="right" onClick={() => drill("Selected cohort", a)}>
            Explore all <ArrowUpRight />
          </button>
        </div>
        {a.slice(0, 6).map((p) => (
          <button key={p.index} onClick={() => show(p)}>
            <b>{p.r[0]}</b>
            <span>Site {p.site}</span>
            <span>{p.month}</span>
            <span>{statuses[p.s]}</span>
            <span>{p.issues.filter((i) => !done(i)).length} open</span>
            <ChevronRight />
          </button>
        ))}
        {!a.length && (
          <p>
            No matching participants. Clear a selection to widen the cohort.
          </p>
        )}
      </section>
    </div>
  );
}
