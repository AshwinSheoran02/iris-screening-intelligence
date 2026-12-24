# IRIS test report

The development sections below describe tests of the original local build. The final section covers the build published in this repository. The original `qa.py` harness is not published because it depends on organizer files.

Ran qa.py using headless Google Chrome via Playwright with offline mode enabled. Opened the packaged file directly. Only the file navigation appeared in the request listener. No console or page errors appeared. The offline run included workbook import and all six downloads.

- Verified 553 randomized rows on drill-down, opened participant details, saved a note with a review, checked the note under Reviewed, reopened the finding and cleared the workspace.
- Site 101 plus March 2026 returned four screened rows. Switched themes and visited analytics, privacy, reports and import.
- Blank CSV and CSV without status blocked import. Duplicate CSV IDs flagged both rows. Invalid XLSX showed an error. The supplied blank template detected both data sheets and ignored XXX placeholder rows.
- Exported synthetic XLSX and imported it again. Both snapshots had 848 screenings and 128 findings. The preview counted 828 lab records. Generated and rendered the PDF locally.
- Independent openpyxl counts yielded 553 randomized, 241 failures and 54 ongoing. These give 65.2%, 28.4% and 6.4%. Median recorded duration was 15 days. Core coverage was 18,406 / 18,656 or 98.7%.
- Checked document width against viewport at 390, 768, 1366, 1440, 1536, 1920 and 2560 pixels. No horizontal page overflow. Inspected screenshots and refined flow paths, chart hover details, table and panel spacing, compact layouts and mobile labels.

Coverage is limited to Chrome and demonstration inputs. The checks sampled filter combinations and did not exhaustively validate every mapping, sort, rule, exported cell, device or malformed workbook. This is not a security audit or clinical validation.

The editorial redesign passed the offline Chrome regression run. The light and dark overviews, mobile layout and updated PDF were visually checked.

## Linked overview regression

Chrome offline run passed with the new overview. Switched Count/Share and area/column modes. Hovered January and verified the linked month label. Dragging January through March selected 147 records. Selecting the first failure reason selected 84. Tested a duration bin, incomplete laboratory records, site-month cell, reset action and randomized drill-down to 553 participants. Reran the review, import, download, responsive width and clear checks.

## Privacy and presentation regression

Chrome offline QA passed after adding the iris priority control, session panel and briefing. Clicking the high arc selected High in the queue. The presentation removed the private navigation and Escape did not reveal the workspace. Captured and inspected the presentation and privacy screens. Generated the 848-row synthetic briefing. Imported eight test records containing a marker in IDs, sites and reason text, added a marked review note and saved another briefing. Checked downloaded HTML for absence of the marker and script tags, and verified suppression text for the small group. This checks the tested path only and does not establish anonymization.

## Published build

The published build removes two reference sheets that had been copied from the organizer's workbook. Rebuilding the unmodified source reproduced the original application byte for byte, and the removed sheets are the only change to the application bundle apart from the recalculated script hash. The demonstration workbook was exported again from the published build, and its master, laboratory and metrics sheets match the original values.

Ran 37 automated checks in Chrome against the published files served over HTTP under the repository path. All passed. After the first page load the browser was switched offline, and every later step ran without a connection.

- Loading: HTTP 200, one request, no console or page errors.
- Demonstration figures: 848 records, 8 sites, 553 randomized, 241 failures, 54 in screening, 98.7% completeness, 128 findings.
- Interaction: iris arc to High queue, timeline drag (147 records), failure reason (84), site and month filters (4), site-month cell, search, drill-down, review state, both themes.
- Data: synthetic workbook import (848 rows, 828 lab records, 128 findings, no absent columns), CSV import, one PDF and five Excel downloads, workspace clearing.
- Privacy: no request after page load, browser storage and cookies empty after import, no identifiers or scripts in the aggregate briefing.
- Layout: no horizontal overflow at 390, 768, 1366, 1440 and 1920 pixels.
- Standalone: `index.html` opened directly from disk with networking disabled.
