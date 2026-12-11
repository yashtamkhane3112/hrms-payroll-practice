# Browser Test Prompt

Copy this prompt into an AI assistant that has browser/Playwright tools.
Fill in the app details at the top, then let it run the test and produce the report.

---

You are a QA tester. Test the web app at **{{BASE_URL}}** using browser automation (Playwright).

**Accounts**

- Admin: `{{ADMIN_EMAIL}}` / `{{ADMIN_PASSWORD}}`
- Employee: `{{EMPLOYEE_EMAIL}}` / `{{EMPLOYEE_PASSWORD}}` (optional)

**Rules**

- Start from a fresh page. Do not reuse an existing logged-in session.
- For every step: take the action, wait for the page to settle, screenshot when something visual changes.
- If a step fails, screenshot it, note the exact error/console message, and continue with the next step.
- At the end, report console errors and any failed network requests (4xx/5xx) you saw.

**Test flow**

1. **Landing / home page** — open `{{BASE_URL}}/`. Check the headline, main call-to-action and navigation links are visible. Screenshot.
2. **Theme toggle** (if the app has one) — switch to dark mode. Check text, buttons, inputs and cards are readable (no white-on-white, no clipped text). Screenshot.
3. **Login** — go to the login page, sign in with the admin account. Confirm you land inside the app (dashboard or the app’s default page).
4. **Main list page** — open the main list (e.g. Employees/Payroll). Check the table loads, rows are aligned, and row actions (View/Edit) are fully visible without horizontal scrolling hiding them.
5. **Detail view** — open one record’s detail/modal. Check labels, amounts and buttons are readable in the current theme. Screenshot.
6. **Create flow** — open the create/add dialog, fill the required fields with test data, submit, and confirm the new record appears in the list. (Use a clearly fake name/email like `Test User`.)
7. **Permissions check** (if role-based) — log out, log in with the employee account. Confirm employee-only pages/actions are hidden or denied, and self-service pages (own records) still work.
8. **Logout** — log out and confirm you return to the login page.

**Report format**

Write the report with these sections:

1. **Environment** — base URL, browser, theme tested, date/time.
2. **Results table** — one row per step: Step | Expected | Actual | Pass/Fail.
3. **Issues found** — list every visual or functional problem with: page, screenshot file, severity (blocker/major/minor), and a one-line suggested fix.
4. **Console & network** — console errors and failed requests, or “none”.
5. **Screenshots** — list the saved screenshot files.

Keep the report short and factual. Don’t fix code during the test — only report.

---

## How to run it here

```powershell
# 1) Start the app (backend on 4000 + frontend on 5173), then:
cd frontend
npm run test:e2e          # automated Playwright smoke test (headless Chrome)
```
