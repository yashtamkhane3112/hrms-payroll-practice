<p align="center">
  <img src="frontend/public/logo.svg" width="72" alt="HRMS logo">
</p>

# HRMS Practice Project

A small HRMS app I built while learning React and TypeScript. Login with
roles, employees, departments, attendance, leave requests, payroll with
payslips, and an admin Access Control page for roles and permissions.
The home page at `/` is a simple landing page — login from there.

The backend is a simple mock API using JSON files for data — this is a
practice project, not production software.

## Screenshots

Landing page:

![Landing page](docs/landing.jpg)

Payroll page (November 2026 demo data):

![Payroll page](docs/payroll.jpg)

## Run it

Backend first:

```bash
cd backend
npm install
npm start        # http://localhost:4000
```

Then the frontend:

```bash
cd frontend
npm install
npm run dev      # http://localhost:5173
```

The frontend calls `/api`, which Vite proxies to port 4000.

## Demo accounts

| Email               | Password     | Role    |
| ------------------- | ------------ | ------- |
| admin@hrms.local    | admin123     | admin   |
| manager@hrms.local  | manager123   | manager |
| employee@hrms.local | employee123  | employee |

## Payroll

Login as admin or manager and open **Payroll**. Pick a month to see gross
pay, PF, ESI, professional tax and TDS per employee, and open a payslip for
the full breakup. Rules are simplified for practice (PF 12% capped at a
15,000 wage, ESI only up to 21,000 gross, flat PT, slab-based TDS), prorated
by paid days. November 2026 (`2026-11`) is the seeded demo month with
attendance records — other months will mostly show zero paid days.

Employees, attendance and leave stay scoped per role: an employee login
only ever sees their own records.

## Tests

```bash
cd frontend && npm test
cd backend && npm test
```
