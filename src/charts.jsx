import React from "react";
import {
  ArrowUpRight,
  Clock3,
  ChevronRight,
  ListChecks,
  GitFork,
  ChartSpline,
  ScanLine,
  ShieldCheck,
} from "lucide-react";
import {
  metrics,
  groups,
  pct,
  statuses,
  categories,
  completeness,
} from "./model";
export const colors = ["#3667ef", "#f17b4b", "#12ac9f", "#e5ce6d", "#acacba"];
export function Flow({ a, m, drill }) {
  let slots = statuses
    .map((label, i) => ({ label, i, n: m.counts[i] }))
    .filter((x) => x.i < 3 || x.n);
  let offset = 0;
  const scale = Math.min(
    106,
    195 / slots.length / Math.max(...slots.map((x) => x.n / (a.length || 1))),
  );
  return (
    <section className="hero">
      <h3>
        <span className="index">01</span> Cohort flow
        <small className="right">
          {new Set(a.map((p) => p.site)).size} site groups ·{" "}
          {new Set(a.map((p) => p.month)).size} cohorts
        </small>
      </h3>
      <div className="journey">
        <button onClick={() => drill("All screened", a)}>
          <small>Total screened</small>
          <strong>{a.length.toLocaleString()}</strong>
          <small>
            Participants <ArrowUpRight />
          </small>
        </button>
        <svg viewBox="0 0 400 240" preserveAspectRatio="none">
          {slots.map(({ i, n }, j) => {
            let end = (240 * (j + 0.5)) / slots.length,
              start = offset,
              ratio = n / (a.length || 1);
            offset += ratio;
            return (
              n > 0 && (
                <g
                  key={i}
                  onClick={() =>
                    drill(
                      statuses[i],
                      a.filter((p) => p.s === i),
                    )
                  }
                >
                  <title>
                    {statuses[i]} · {n}
                  </title>
                  <defs>
                    <linearGradient id={"c" + i}>
                      <stop stopColor="#507bfa" stopOpacity=".38" />
                      <stop
                        offset=".32"
                        stopColor="#719dfa"
                        stopOpacity=".72"
                      />
                      <stop
                        offset=".72"
                        stopColor={colors[i]}
                        stopOpacity=".88"
                      />
                      <stop offset="1" stopColor={colors[i]} />
                    </linearGradient>
                  </defs>
                  {Array.from({ length: Math.ceil(216 * ratio) }, (_, k) => {
                    const t = k / (216 * ratio),
                      y = 120 + (start + t * ratio - 0.5) * 132,
                      z = end + (t - 0.5) * scale * ratio,
                      mid = 120 + (start + t * ratio - 0.5) * 88,
                      wave = 12 * Math.sin(3.14 * (start + t * ratio));
                    return (
                      <path
                        key={k}
                        d={`M0 ${y} C65 ${y}, 102 ${mid + wave}, 175 ${mid} S294 ${z - 9 * Math.cos(i * 2)}, 400 ${z}`}
                        stroke={"url(#c" + i + ")"}
                        strokeWidth={k % 12 === 0 ? 1.65 : 0.68}
                        fill="none"
                        opacity={0.48 + 0.42 * Math.sin(t * 17 + i) ** 2}
                      />
                    );
                  })}
                  <rect
                    x="0"
                    width="4"
                    y={54 + 132 * start}
                    height={132 * ratio}
                    fill="#6588ee"
                  />
                  <rect
                    x="395"
                    width="5"
                    rx="2"
                    y={end - (scale * ratio) / 2}
                    height={scale * ratio}
                    fill={colors[i]}
                  />
                </g>
              )
            );
          })}
        </svg>
        <div className="ends">
          {slots.map(({ label, i, n }) => (
            <button
              key={i}
              onClick={() =>
                drill(
                  label,
                  a.filter((p) => p.s === i),
                )
              }
            >
              <small>{label}</small>
              <b>{n}</b>{" "}
              <em style={{ color: colors[i] }}>{pct(n, a.length)}</em>
            </button>
          ))}
        </div>
      </div>
      <div className="foot">
        {[
          ["Success rate", m.success, (p) => [0, 3].includes(p.s)],
          ["Failure rate", m.failure, (p) => p.s === 1],
          ["Median duration", m.median + " days", (p) => p.days != null],
        ].map(([k, v, f]) => (
          <button
            key={k}
            title={
              k === "Median duration"
                ? "Consent to decision · " + m.durationN + " dated records"
                : "Share of all screened · success includes enrolled"
            }
            onClick={() => drill(k, a.filter(f))}
          >
            {k}
            <b>{v}</b>
          </button>
        ))}
      </div>
    </section>
  );
}
export function Quality({ m, issues, go, a, drill }) {
  let high = issues.filter((i) => i.level === "High");
  return (
    <section>
      <h3>
        <span className="index">02</span> Data quality
        <button
          className="right icon"
          aria-label="Review issues"
          onClick={() => go(2)}
        >
          <ArrowUpRight />
        </button>
      </h3>
      <button
        className="gauge"
        title="Populated core fields across screened rows · inspect incomplete records"
        onClick={() =>
          drill(
            "Incomplete records",
            a.filter((p) => completeness([p]) !== "100.0%"),
          )
        }
      >
        <svg viewBox="0 0 240 144">
          {Array.from({ length: 96 }, (_, i) => (
            <path
              key={i}
              transform={"rotate(" + (-105 + (i * 210) / 95) + " 120 120)"}
              d="M120 4v25"
              stroke={
                i < parseFloat(m.quality) * 0.96
                  ? "hsl(" + (233 - i * 0.63) + " 84% " + (57 - i * 0.1) + "%)"
                  : "var(--line)"
              }
              strokeWidth="2.6"
            />
          ))}
        </svg>
        <div>
          <strong>{m.quality}</strong>Data completeness
        </div>
      </button>
      <button className="issue" onClick={() => go(2)}>
        <ListChecks />
        Open issues <b>{issues.length}</b>
        <ChevronRight />
      </button>
      <button className="issue" onClick={() => go(2, "High")}>
        <i className="dot" />
        High priority <b>{high.length}</b>
        <ChevronRight />
      </button>
    </section>
  );
}
export function Trend({ a, drill }) {
  let [tip, setTip] = React.useState(null);
  let data = [...groups(a, (p) => p.month)].sort(),
    max = Math.max(4, ...data.map((d) => d[1].length)),
    top = Math.ceil(max / 20) * 20,
    w = 600 / data.length;
  return (
    <section className="trends">
      <h3>
        <span className="index">03</span> Screening trends
        <small className="right">Monthly cohorts</small>
      </h3>
      <div className="legend">
        {["Screened", "Randomized", "Screen failed"].map((x, i) => (
          <span key={x}>
            <i style={{ background: ["#233b76", "#4079ff", "#f18153"][i] }} />
            {x}
          </span>
        ))}
      </div>
      {!a.length ? (
        "No screenings in scope"
      ) : (
        <svg className="trend" viewBox="0 0 646 202">
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i}>
              <text x="0" y={15 + i * 39}>
                {top - (i * top) / 4}
              </text>
              <path
                stroke="var(--line)"
                strokeDasharray="4 4"
                d={"M34 " + (11 + i * 39) + "h607"}
              />
            </g>
          ))}
          {["#233b76", "#4079ff", "#f18153"].map((c, i) => {
            let d = data.map(([, v], j) => [
                34 + w * (j + 0.5),
                167 -
                  (156 *
                    (i ? v.filter((p) => p.s === i - 1).length : v.length)) /
                    top,
              ]),
              path = d
                .map(([x, y], j) =>
                  j
                    ? `C${x - w / 2} ${d[j - 1][1]} ${x - w / 2} ${y} ${x} ${y}`
                    : "M" + x + " " + y,
                )
                .join(" ");
            return (
              <g key={c}>
                <defs>
                  <linearGradient id={"t" + i} x2="0" y2="1">
                    <stop stopColor={c} stopOpacity=".19" />
                    <stop offset="1" stopColor={c} stopOpacity=".01" />
                  </linearGradient>
                </defs>
                <path
                  d={path + "V167H" + d[0][0] + "Z"}
                  fill={"url(#t" + i + ")"}
                />
                <path d={path} stroke={c} strokeWidth="2.6" fill="none" />
                {d.map(([x, y], j) => (
                  <circle
                    key={j}
                    cx={x}
                    cy={y}
                    r="3"
                    fill={c}
                    stroke="var(--panel)"
                  />
                ))}
              </g>
            );
          })}
          {data.map(([k, v], i) => (
            <g
              className="hit"
              onMouseEnter={() => setTip({ k, v, i })}
              onMouseLeave={() => setTip(null)}
              key={k}
              onClick={() => drill(k, v)}
            >
              <rect x={34 + i * w} y="0" width={w} height="175">
                <title>
                  {k +
                    " · " +
                    v.length +
                    " screened · " +
                    metrics(v).counts[0] +
                    " randomized · " +
                    metrics(v).counts[1] +
                    " failed"}
                </title>
              </rect>
              {i % Math.ceil(data.length / 12) === 0 && (
                <text textAnchor="middle" x={34 + w * (i + 0.5)} y="195">
                  {k === "Undated"
                    ? "N/A"
                    : new Date(k + "-01T12:00").toLocaleString("en", {
                        month: "short",
                      })}
                </text>
              )}
            </g>
          ))}
        </svg>
      )}
      {tip && (
        <div
          className="tooltip"
          style={{ left: Math.min(68, 8 + (tip.i / data.length) * 80) + "%" }}
        >
          <b>{tip.k}</b>
          <br />
          {tip.v.length} screened
          <br />
          {metrics(tip.v).counts[0]} randomized
          <br />
          {metrics(tip.v).counts[1]} failed
        </div>
      )}
    </section>
  );
}
export function Bars({ title, rows, total, drill, quality }) {
  return (
    <section>
      <h3>
        {title === "Failure reasons" && <span className="index">04</span>}
        {title}
        <small className="right">
          {quality ? "Core fields" : total + " records"}
        </small>
      </h3>
      <div className="bars">
        {rows.length
          ? rows.map(([k, v], i) => {
              let rate = quality
                ? completeness(v, categories[k])
                : pct(v.length, total);
              return (
                <button
                  key={k}
                  onClick={() =>
                    drill(
                      k,
                      quality
                        ? v.filter(
                            (p) =>
                              completeness([p], categories[k]) !== "100.0%",
                          )
                        : v,
                    )
                  }
                >
                  <span>{k}</span>
                  <b>{quality ? "" : v.length}</b>
                  <small>{rate}</small>
                  <div>
                    <div
                      style={{
                        width: rate === "—" ? 0 : rate,
                        background: quality
                          ? "#1cbba2"
                          : [
                              "#f47b47",
                              "#fa9966",
                              "#ffb486",
                              "#ffc299",
                              "#ffcfae",
                            ][Math.min(i, 4)],
                      }}
                    />
                  </div>
                </button>
              );
            })
          : "No matching records"}
      </div>
    </section>
  );
}
