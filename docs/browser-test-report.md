# Browser Test Report

Prompt used: [browser-test-prompt.md](./browser-test-prompt.md)

## Environment

- Date: 2026-12-11
- App: HRMS Payroll Practice (this repo), demo instance
- URL: `http://localhost:5174` (frontend) / `http://localhost:4100` (backend)
- Browser: Playwright MCP with installed Google Chrome (`channel: 'chrome'`)
- Account: admin (`admin@hrms.local`)

## Results

| Step | Expected | Actual | Result |
| --- | --- | --- | --- |
| 1. Landing page | Headline, features and Login visible | Rendered correctly in light mode | Pass |
| 2. Dark mode toggle | Theme switches, text/buttons readable | Dark theme applied; headless evidence in screenshots below | Pass |
| 3. Login (admin) | Lands on dashboard | Redirected to `/app/dashboard` | Pass |
| 4. Dashboard | Stat cards + recent employees with departments | Departments shown (Engineering, HR, …) after fix | Pass |
| 5. Payroll page | Summary table loads, actions visible | 8 employees, amounts correct; actions sticky-visible | Pass |
| 6. Payslip modal | Full breakup readable in dark mode | Gross/deductions/net correct, Print button visible | Pass |
| 7. Employee permissions | Summary endpoint denied for employee | `403` (verified via API smoke test) | Pass |
| 8. Console / network | No console errors; API calls succeed | 0 console errors; login/dashboard/payroll/payslip all `200` | Pass |

## Issues found and fixed during this test

1. **Dark-mode secondary buttons unreadable** (Refresh, Print payslip, landing secondary button) — fixed with dark surface/border colors.
2. **Active tab/sidebar pill low contrast in dark** (white on lavender) — dark text on primary in dark mode.
3. **Login page hard purple band in dark** — plain dark background in dark mode.
4. **Payroll actions cut off at narrow widths** — sticky Actions column; Net Pay moved next to Gross so the key figure is always visible without scrolling.
5. **Dashboard recent employees showed “—” for department** — backend now returns department names.
6. Native controls (month picker, selects, scrollbars) now follow the theme via `color-scheme`.
7. **Dark status badges for Late/Half-day and disabled buttons** still used light backgrounds with light text (invisible in dark) — now dark-tinted with light text, matching the other status badges.

## Screenshots

- `docs/screenshots/mcp-landing.png` — landing, light
- `docs/screenshots/mcp-landing-dark.png` — landing, dark (after toggle)
- `docs/screenshots/mcp-payroll-dark.png` — payroll summary, dark
- `docs/screenshots/mcp-payslip-modal-dark.png` — payslip modal, dark

Automated counterpart: `frontend/e2e/smoke.spec.ts` (`npm run test:e2e`) covers landing → login → payroll and the dark toggle.
