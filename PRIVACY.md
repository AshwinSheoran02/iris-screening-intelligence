# Privacy

**Your data stays on your device.** This page explains how that works and where the limits are.

## Two separate things

| Static website hosting | Clinical data processing |
|---|---|
| GitHub Pages delivers `index.html` to your browser. | Your browser reads, checks and displays imported files. |
| GitHub receives ordinary web request metadata, such as IP address, browser type and time. | No imported record is sent to GitHub, Token Tribe or anyone else. |
| Governed by GitHub's privacy statement. | Governed by where you open the file and save your exports. |

To avoid contacting a web host at all, download the [offline copy](demo/IRIS_Offline.zip) and open it locally.

## How imported data is handled

- **Read locally.** XLSX and CSV files are parsed by JavaScript inside the page.
- **Held in memory.** Records, findings and notes exist only in the open tab. IRIS does not write them to cookies, local storage, session storage or IndexedDB.
- **Removed on clear or reload.** Use On-device only, then Clear workspace. Reloading restores the synthetic demo.
- **Exported only when you ask.** PDF and Excel files are created in the browser and saved to your device.

## Technical controls

The page carries this Content Security Policy, where the script hash is generated at build time:

```text
default-src 'none'; script-src 'sha256-...'; style-src 'unsafe-inline';
font-src data:; img-src data: blob:; connect-src 'none';
base-uri 'none'; form-action 'none'
```

`connect-src 'none'` blocks fetch, XHR, WebSocket and beacon connections. Only the bundled script matching the hash can run. The application contains no analytics, tracking, external fonts, CDN dependencies or sign-in.

## Aggregate-only briefing

Present aggregates removes participant records from the rendered view and shows whole-study totals. The saved briefing contains no scripts or row-level data. A breakdown is hidden when any nonzero group has fewer than five observations, and the briefing is withheld for fewer than five records. Five is an illustrative threshold. Repeated exports and outside information can still allow inference.

## Limits

- Exports are unencrypted. Excel files can contain identifiers and notes, and they stay on your device after the workspace is cleared.
- The web resource counter in the privacy panel reads browser performance entries. It is not a device-wide traffic monitor.
- IRIS cannot control browser extensions, the operating system, screen recording or other software on the device.
- IRIS is a prototype. It has no privacy, security or regulatory certification.

Use synthetic or appropriately authorized, de-identified data only.
