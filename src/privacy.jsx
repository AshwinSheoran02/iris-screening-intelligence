import React, { useEffect, useRef, useState } from "react";
import {
  ShieldCheck,
  ArrowUpRight,
  Monitor,
  LockKeyhole,
  Download,
  ChevronRight,
  EyeOff,
  CloudOff,
  X,
  Check,
} from "lucide-react";
import { statuses, pct } from "./model";

const bands = ["High", "Medium", "Low"];
const hues = ["#ff763e", "#ffd596", "#b2a7ff"];
function draw(canvas, counts, active) {
  const ctx = canvas.getContext("2d");
  ctx.setTransform(2, 0, 0, 2, 600, 300);
  ctx.clearRect(-300, -150, 600, 300);
  let seed = 724;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const tau = Math.PI * 2;
  const arc = (r, color, w, a = 0, b = tau) => {
    ctx.beginPath();
    ctx.arc(0, 0, r, a, b);
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.stroke();
  };
  let wash = ctx.createRadialGradient(0, 0, 44, 0, 0, 130);
  ["#091424", "#0c4654", "#277581", "#143e56", "#060f20"].forEach((c, i) =>
    wash.addColorStop(i / 4, c),
  );
  ctx.fillStyle = wash;
  ctx.beginPath();
  ctx.arc(0, 0, 125, 0, tau);
  ctx.fill();
  ctx.globalCompositeOperation = "lighter";
  for (let j = 0; j < 3600; j++) {
    const a = rand() * tau,
      flame = Math.sin(a * 19) + Math.cos(a * 31) + Math.sin(a * 9),
      r = 46 + rand() * 18,
      R = 120 - rand() * 24;
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.bezierCurveTo(
      69 + flame * 4,
      flame * 6 + rand() * 12,
      80 + rand() * 22,
      -10 + flame * 2,
      R,
      0,
    );
    ctx.strokeStyle = j % 6 === 0 ? "#98fff9" : "#5caac8";
    ctx.globalAlpha = (0.012 + rand() ** 5 * 0.18) * (0.8 + 0.15 * flame);
    ctx.lineWidth = 0.15 + rand() * 0.7;
    ctx.stroke();
    ctx.restore();
  }
  for (let i = 0; i < 1700; i++) {
    const a = rand() * tau,
      r = 50 + rand() * 73;
    ctx.fillStyle = "#a3fcff";
    ctx.globalAlpha = rand() ** 3 * 0.66;
    ctx.beginPath();
    ctx.arc(Math.sin(a) * r, Math.cos(a) * r, rand() * 0.8, 0, tau);
    ctx.fill();
  }
  ctx.globalAlpha = 0.45;
  arc(126, "#79c7d7", 0.5);
  arc(48, "#8bfdff", 0.7);
  for (let j = 0; j < 180; j++)
    arc(
      j % 5 ? 134 : 136,
      "#86adbf",
      j % 5 ? 2 : 6,
      (j * tau) / 180,
      (j * tau) / 180 + 0.004,
    );
  const total = counts.reduce((x, y) => x + y, 0);
  let start = -1.25;
  counts.forEach((n, i) => {
    if (!n) return;
    let span = (n / total) * tau;
    ctx.globalAlpha = active === null || active === i ? 0.96 : 0.2;
    ctx.shadowColor = hues[i];
    ctx.shadowBlur = 22;
    arc(
      118,
      hues[i],
      active === i ? 5 : 2.5,
      start,
      start + span - Math.min(0.045, span * 0.2),
    );
    ctx.shadowBlur = 0;
    for (let j = 0; j < Math.min(n, 350); j++) {
      let t = start + ((j + 0.5) * span) / Math.min(n, 350);
      let r = 81 + rand() * 29;
      ctx.save();
      ctx.rotate(t);
      ctx.fillStyle = hues[i];
      ctx.shadowColor = hues[i];
      ctx.shadowBlur = 13;
      ctx.beginPath();
      ctx.arc(r, 0, 1.4, 0, tau);
      ctx.fill();
      ctx.restore();
    }
    start += span;
  });
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
}
export function Lens({ open, show, go }) {
  const [active, H] = useState(null),
    ref = useRef(null);
  const counts = bands.map((k) => open.filter((i) => i.level === k).length);
  const key = counts.join();
  useEffect(() => draw(ref.current, counts, active), [key, active]);
  function hit(e) {
    const b = ref.current.getBoundingClientRect(),
      x = ((e.clientX - b.left) * 600) / b.width - 300,
      y = ((e.clientY - b.top) * 300) / b.height - 150;
    if (Math.hypot(x, y) < 48 || Math.hypot(x, y) > 140) return null;
    let n =
      (((Math.atan2(y, x) + 1.25 + 2 * Math.PI) % (2 * Math.PI)) /
        (2 * Math.PI)) *
      open.length;
    for (let i = 0; i < 3; i++) {
      n -= counts[i];
      if (n < 0) return i;
    }
    return null;
  }
  return (
    <div className="lens">
      <div className="promise">
        <button onClick={() => show("Privacy")}>
          <ShieldCheck /> PRIVATE WORKSPACE <ArrowUpRight />
        </button>
        <h2>
          Your data stays
          <br />
          on your device.
        </h2>
        <button className="present" onClick={() => show("Briefing")}>
          <Monitor /> Present aggregates
        </button>
      </div>
      <div className="optic">
        <canvas
          width="1200"
          height="600"
          ref={ref}
          onPointerMove={(e) => H(hit(e))}
          onPointerLeave={() => H(null)}
          onClick={(e) => {
            let i = hit(e);
            if (i != null) go(2, bands[i]);
          }}
        />
        <button onClick={() => go(2, active === null ? "" : bands[active])}>
          <strong>{active == null ? open.length : counts[active]}</strong>
          {active === null ? "Open issues" : bands[active]}
        </button>
      </div>
      <div className="priorities">
        <div>
          Review priority{" "}
          <button onClick={() => go(2)}>
            View queue <ArrowUpRight />
          </button>
        </div>
        {bands.map((k, i) => (
          <button
            key={k}
            onClick={() => go(2, k)}
            onMouseEnter={() => H(i)}
            onMouseLeave={() => H(null)}
            onFocus={() => H(i)}
            onBlur={() => H(null)}
            style={{ "--tint": hues[i] }}
          >
            <i />
            {k}
            <span>
              <em
                style={{ width: (counts[i] / (open.length || 1)) * 100 + "%" }}
              />
            </span>
            <b>{counts[i]}</b>
            <ChevronRight />
          </button>
        ))}
      </div>
    </div>
  );
}
export function Policy({ people, data, downloads, show }) {
  const csp =
    document.querySelector('meta[http-equiv="Content-Security-Policy"]')
      ?.content || "";
  const observed = () =>
    performance
      .getEntriesByType("resource")
      .filter((e) => /^https?:/i.test(e.name)).length;
  const [n, update] = useState(observed);
  return (
    <>
      <div className="trust">
        <ShieldCheck />
        <h2>Your data stays on your device.</h2>
        <p>
          IRIS reads and reconciles records in this browser tab. No cloud
          account or upload is needed.
        </p>
      </div>
      <h3>Session details</h3>
      {[
        [Monitor, "Screening records", people.length],
        [Check, "Lab records", data.labs.length],
        [
          CloudOff,
          "Network connections by policy",
          csp.includes("connect-src 'none'") ? "Blocked" : "Unverified",
        ],
        [LockKeyhole, "App storage", "Memory only"],
        [Download, "Export requests", downloads],
      ].map(([Icon, k, v]) => (
        <div className="proof" key={k}>
          <Icon />
          {k}
          <b>{v}</b>
        </div>
      ))}
      <div className="proof">
        <button onClick={() => update(observed())}>
          Recheck web resources
        </button>
        <b>{n} observed</b>
      </div>
      <p>
        Counts HTTP and HTTPS resource entries visible to this page. This is not
        a device-wide traffic monitor.
      </p>
      <button className="outline" onClick={() => show("Briefing")}>
        <EyeOff />
        Preview aggregate briefing
      </button>
    </>
  );
}
// Pass only fixed labels, numeric counts and a demo flag to the export boundary.
export function rollup(people, issues, done, synthetic) {
  const outcomes = statuses.map((s) => 0),
    priority = [0, 0, 0];
  for (const p of people) outcomes[p.s]++;
  for (const issue of issues)
    if (!done(issue)) priority[bands.indexOf(issue.level)]++;
  return { synthetic: !!synthetic, total: people.length, outcomes, priority };
}
function briefHTML({ synthetic, total, outcomes, priority }) {
  const rows = (labels, values) => {
    if (values.some((n) => n > 0 && n < 5))
      return "<p>Breakdown hidden because a group has fewer than five observations.</p>";
    const sum = values.reduce((n, v) => n + v, 0);
    return labels
      .map(
        (k, i) =>
          "<div><span>" +
          k +
          '</span><meter value="' +
          values[i] +
          '" max="' +
          (sum || 1) +
          '"></meter><b>' +
          values[i] +
          "</b><small>" +
          pct(values[i], sum) +
          "</small></div>",
      )
      .join("");
  };
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none';style-src 'unsafe-inline';base-uri 'none';form-action 'none'"><meta name="viewport" content="width=device-width,initial-scale=1"><title>IRIS · Study briefing</title><style>
 body{margin:0;background:#f1f6f7;color:#10283a;font:16px system-ui}main{max-width:950px;margin:auto;padding:clamp(12px,2.4vw,36px)}header{padding:32px;background:radial-gradient(ellipse at 92% 120%,#197b7e,#0b1e32 70%);color:white;border-radius:22px;letter-spacing:2px;font-size:12px}h1{font-weight:400;letter-spacing:-.04em;font-size:clamp(26px,4vw,52px);margin:18px 0 0}h2{font-size:19px;font-weight:550}section{background:white;padding:10px 25px 20px;border-radius:20px;margin:15px 0}div{display:grid;grid-template-columns:32% 1fr 12% 16%;align-items:center;text-align:right;border-top:1px solid #e6eeee;padding:8px 0}span{text-align:left}meter{width:100%}meter::-webkit-meter-optimum-value{background:#128f87}small,footer{color:#526a75;font-size:13px}footer{line-height:1.6} @media(max-width:540px){div{font-size:12px}small{font-size:11px}}
 </style><main><header>IRIS　 /　 ${synthetic ? "SYNTHETIC DEMO" : "FULL STUDY"}　 /　 AGGREGATES ONLY<h1>${total} screening records</h1></header><section><h2>Screening outcomes</h2>${rows(statuses, outcomes)}</section><section><h2>Open findings by priority</h2>${rows(bands, priority)}</section><footer>Whole study · Dashboard filters excluded. Percentages use all screenings or all open findings respectively. No record-level data included. Review disclosure risk before distribution.</footer></main></html>`;
}
export function Briefing({ summary, exit, log }) {
  const [confirm, C] = useState(false),
    preview = useRef(null);
  const html = summary.total >= 5 ? briefHTML(summary) : null;
  useEffect(() => {
    if (!html) return;
    const node=preview.current
    const root=node.shadowRoot||node.attachShadow({mode:"open"})
    // Render the numeric-only document without the private dashboard DOM.
    root.innerHTML=html.slice(html.indexOf("<style>"),html.indexOf("</main>")+7).replace("body{",":host{")
  }, [html]);
  function save() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([html], { type: "text/html" }));
    a.download = "IRIS_Aggregates.html";
    a.click();
    log();
    setTimeout(() => URL.revokeObjectURL(a.href), 15000);
  }
  return (
    <div className="project">
      <div className="deck">
        <div className="controls">
          <EyeOff />
          Aggregate view
          <button className="right" disabled={!html} onClick={save}>
            <Download />
            Save briefing
          </button>
          <button onClick={() => C(true)}>
            <X />
            Exit
          </button>
        </div>
        {html ? (
          <article className="aggregate" ref={preview}
          />
        ) : (
          <p>Briefing withheld for fewer than five screening records.</p>
        )}
        {confirm && (
          <div className="exit">
            <h2>Return to private records?</h2>
            <p>Stop screen sharing before returning to IRIS.</p>
            <button className="solid" onClick={exit}>
              Return to workspace
            </button>
            <button onClick={() => C(false)}>Keep presenting</button>
          </div>
        )}
      </div>
    </div>
  );
}
