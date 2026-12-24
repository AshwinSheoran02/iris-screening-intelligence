<div align="center">

# IRIS

### Privacy-first clinical trial screening intelligence

**Your data stays on your device.**

[**Open the live demo**](https://ashwin.top/iris-screening-intelligence/) &nbsp;·&nbsp; [Download the synthetic dataset](https://github.com/AshwinSheoran02/iris-screening-intelligence/raw/main/demo/IRIS_Synthetic_Dataset.xlsx) &nbsp;·&nbsp; [Privacy](PRIVACY.md) &nbsp;·&nbsp; [Test report](TEST_REPORT.md)

Team Token Tribe · XLRI Delhi NCR · Novartis NEST 3.0 · PS02 Baseline Screening Data Dashboard

</div>

[![IRIS screening overview](screenshots/Light.png)](https://ashwin.top/iris-screening-intelligence/)

IRIS brings screening case report forms and laboratory transfers into one linked workspace, checks them against each other, and turns every discrepancy into a reviewable finding. It runs entirely in the browser: no account, no backend, no upload.

> IRIS is an independent competition prototype developed by Token Tribe for Novartis NEST 3.0. It is not a Novartis product, is not endorsed by Novartis, and is not validated clinical software. All bundled data is synthetic.

## The demonstration study

The live demo opens directly on a populated synthetic oncology study. These figures are computed by the application from the bundled dataset.

| 848 | 8 | 553 | 241 | 54 | 98.7% | 128 |
|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| screening records | clinical sites | randomized | screen failures | in screening | core field completeness | initial findings |

They describe generated data. They are not clinical outcomes or evidence of performance.

## The problem

Screening data is the first data a clinical study collects, and gaps left unresolved there carry into every later review. In practice it is scattered across CRF listings, reports and vendor files that are reconciled by hand in spreadsheets. Clinical development and data management teams lack one place to see who was screened, why participants failed, which records disagree, and what still needs follow-up.

## What IRIS does

| Capability | Detail |
|---|---|
| **Linked analytics** | Timeline, failure ring, site matrix, duration histogram and completeness meters share one filter state. Select in one and the rest respond. |
| **Participant explorer** | Search, multi-column sort, column selection, and a full record for each participant with timeline, findings and matched lab panel. |
| **Lab reconciliation** | Matches laboratory rows to master records by subject ID. Flags missing panels, unmatched IDs, incomplete panels, and status or arm disagreements. |
| **Configurable validation** | Choose required fields and the interquartile-range threshold for lab outliers. Also checks duplicates, dates, consent and treatment allocation. |
| **Review queue** | Findings ranked High, Medium and Low, with notes and reviewed or reopened states for the session. |
| **Import** | XLSX or CSV up to 25 MB, with column mapping and a preview before anything is replaced. |
| **Local reports** | One PDF summary and five Excel workbooks, generated on the device. |
| **Aggregate presentation** | Hides participant records while projecting and exports a script-free briefing that contains totals only. |

### Interactive iris

The iris at the center of the overview is a working control. Each arc shows the share of open findings at one priority. Select an arc to open that part of the review queue.

<table>
<tr>
<td width="50%"><img src="screenshots/Analytics.png" alt="Cohort flow, data quality and screening trends"><br><b>Analytics</b></td>
<td width="50%"><img src="screenshots/Range.png" alt="Overview filtered to January through March"><br><b>Linked range filter</b></td>
</tr>
<tr>
<td><img src="screenshots/Explorer.png" alt="Participant explorer table"><br><b>Participant explorer</b></td>
<td><img src="screenshots/Detail.png" alt="Participant detail panel"><br><b>Participant drill-down</b></td>
</tr>
<tr>
<td><img src="screenshots/Review.png" alt="Prioritized review queue"><br><b>Review queue</b></td>
<td><img src="screenshots/Privacy.png" alt="Privacy and session panel"><br><b>Privacy panel</b></td>
</tr>
<tr>
<td><img src="screenshots/Briefing.png" alt="Aggregate-only presentation"><br><b>Aggregate presentation</b></td>
<td><img src="screenshots/Dark.png" alt="Dark theme"><br><b>Dark theme</b></td>
</tr>
</table>

## Privacy architecture

Website hosting and clinical data processing are separate. GitHub Pages delivers one static file. Everything after that happens in the browser tab.

```mermaid
flowchart LR
    subgraph H["GitHub Pages: static hosting"]
        S["index.html<br/>app, styles, font, libraries"]
    end
    subgraph D["Your device: browser tab"]
        F["XLSX or CSV file"] --> P["Parse and map"]
        P --> R["Reconcile and validate"]
        R --> M[("Session memory")]
        M --> V["Dashboards and review queue"]
        M --> E["PDF and Excel reports"]
        M --> A["Aggregate-only briefing"]
    end
    S -- "one-time page load" --> V
    D -. "blocked by CSP: connect-src 'none'" .-x X["APIs, analytics, cloud storage"]
```

- A Content Security Policy sets `connect-src 'none'` and only runs the script whose hash it names.
- Imported records live in memory. They are not written to cookies, local storage or IndexedDB, and reloading or clearing the workspace removes them.
- There is no telemetry, external font, CDN or third-party service.
- GitHub receives ordinary web request metadata, such as an IP address, when the page loads. It does not receive imported records.

Details and limits are in [PRIVACY.md](PRIVACY.md).

## Try it

1. Open the [live demo](https://ashwin.top/iris-screening-intelligence/). The synthetic study is already loaded.
2. Drag across the timeline to select months, or select a failure reason or site cell.
3. Select an arc of the iris to open findings of that priority, then review one and add a note.
4. Open **Participants** and select a row for the full record.
5. Choose **Import data** and load the [synthetic workbook](demo/IRIS_Synthetic_Dataset.xlsx) to see mapping and validation.
6. Choose **Present aggregates** for the projection-safe view.
7. Open **On-device only**, then **Clear workspace**, to discard the session.

Current desktop Chrome is recommended.

### Run it offline

Download [IRIS_Offline.zip](https://github.com/AshwinSheoran02/iris-screening-intelligence/raw/main/demo/IRIS_Offline.zip), unzip it and open `IRIS.html` in Chrome. It is the same file as `index.html`. The single file includes the application, font and libraries, so it needs no installation or connection. The hosted page also keeps working if the connection drops after it loads.

## Technical architecture

```mermaid
flowchart TD
    IO["io.js<br/>ExcelJS import and export, jsPDF"] --> MO["model.js<br/>demo data, reconciliation, rules, metrics"]
    SC["schema.json<br/>field names"] --> MO
    MO --> AP["app.jsx<br/>session state, explorer, queue, import"]
    AP --> WS["workspace.jsx<br/>linked overview"]
    AP --> CH["charts.jsx<br/>SVG analytics"]
    AP --> PR["privacy.jsx<br/>iris, policy panel, briefing"]
    WS & CH & PR --> BU["build.cjs<br/>esbuild bundle, inline assets, CSP hash"]
    BU --> IX["index.html"]
```

React renders the interface. Charts are hand-built SVG and the iris is drawn on canvas. There is no charting library or server component.

### Build from source

Requires a current Node.js release (22 or later).

```bash
cd src
npm ci
node build.cjs
```

This regenerates `index.html` in the repository root and recalculates the script hash in the policy.

### Repository

```text
index.html      Standalone application served by GitHub Pages
src/            Source and build script
demo/           Synthetic workbook, aggregate briefing and offline copy
screenshots/    Interface captures
PRIVACY.md      Data handling and limits
TEST_REPORT.md  Checks performed and their scope
```

## Synthetic dataset

[`IRIS_Synthetic_Dataset.xlsx`](demo/IRIS_Synthetic_Dataset.xlsx) is generated by the application with a fixed seed. It holds 848 screening rows, 828 laboratory rows and a metrics sheet, with discrepancies seeded for the validation rules to find. No row represents a real person. Field names follow the structure of the challenge data so that compatible workbooks can be imported. The organizer's checklist and instruction sheets are not included.

## Known limitations

- Prototype only. It has had no clinical validation, security audit or regulatory compliance assessment.
- Tested in Chrome. Other browsers may differ.
- Subject IDs match exactly after trimming. Repeat laboratory visits are flagged, not reconciled.
- Each master row counts as one screening, so resolve duplicates before relying on totals.
- Outlier flags are statistical prompts to check a source value. They do not determine eligibility.
- Review notes last for the session. There is no saved audit trail or multiuser collaboration.
- Data refresh is manual. There are no live feeds from clinical systems.
- Exports are unencrypted and can contain participant-level data.
- Small-group suppression in the briefing reduces disclosure risk. It does not guarantee anonymity.
- Large workbooks may briefly pause the interface.

Use synthetic or appropriately authorized, de-identified data only.

## Team Token Tribe

| | |
|---|---|
| **Ashwin Sheoran** | Team Leader |
| **Arnab Mondal** | Member |
| **Anirban Samanta** | Member |
| **Aditya Paul** | Member |

XLRI Delhi NCR

Developed for Novartis NEST 3.0, Problem Statement PS02: Baseline Screening Data Dashboard. Novartis and NEST are referenced only to identify the competition.

No open-source license has been granted for this project. Bundled third-party libraries and the DM Sans font remain under their own licenses.
