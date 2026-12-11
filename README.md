# HRMS Practice Project

A small HRMS app I built while learning React and TypeScript. Login with
roles, employees, departments, attendance, leave requests, and an admin
Access Control page for roles and permissions.

The backend is a simple mock API using JSON files for data — this is a
practice project, not production software.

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

## Tests

```bash
cd frontend && npm test
cd backend && npm test
```
