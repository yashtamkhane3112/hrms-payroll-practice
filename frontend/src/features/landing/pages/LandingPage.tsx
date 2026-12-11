import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ThemeToggle } from '@shared/components/ThemeToggle';

function IconUsers() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <circle cx="9" cy="8" r="3.5" />
      <path d="M3 20c0-3.3 2.7-5 6-5s6 1.7 6 5" />
      <path d="M16 5.5a3.5 3.5 0 0 1 0 6.5" />
      <path d="M17.5 15.3c2 .5 3.5 2 3.5 4.7" />
    </svg>
  );
}

function IconCalendar() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M8 3v4M16 3v4M3 10h18" />
    </svg>
  );
}

function IconPayroll() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <rect x="3" y="6" width="18" height="13" rx="2" />
      <path d="M3 10h18" />
      <path d="M7 15h4" />
    </svg>
  );
}

function IconShield() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  );
}

const FEATURES = [
  {
    icon: <IconUsers />,
    title: 'Employees and departments',
    text: 'Add and edit employee records, search and filter by department or status, and keep departments tidy (one can\'t be deleted while people are in it).',
  },
  {
    icon: <IconCalendar />,
    title: 'Attendance and leave',
    text: 'Mark present, late, absent or half-day, work out working hours, and handle leave requests — apply, approve or reject.',
  },
  {
    icon: <IconPayroll />,
    title: 'Payroll and payslips',
    text: 'Monthly salary worked out from paid days with PF, ESI, professional tax and TDS (simplified rules for practice). Open any employee to see the full payslip.',
  },
  {
    icon: <IconShield />,
    title: 'Roles and permissions',
    text: 'Admins assign roles to users and control exactly what each role can do from the Access Control page. Employees only ever see their own records.',
  },
];

const PREVIEW_ROWS = [
  { initials: 'AR', name: 'Asha Rao', detail: 'Frontend Dev · Engineering', amount: '₹66,893' },
  { initials: 'RK', name: 'Ravi Kumar', detail: 'Sales Exec · Sales', amount: '₹44,488' },
  { initials: 'NS', name: 'Neha Shah', detail: 'Backend Dev · Engineering', amount: '₹72,590' },
];

const DEMO_ACCOUNTS = [
  { email: 'admin@hrms.local', password: 'admin123', role: 'Admin' },
  { email: 'manager@hrms.local', password: 'manager123', role: 'Manager' },
  { email: 'employee@hrms.local', password: 'employee123', role: 'Employee' },
];

export function LandingPage() {
  // Scroll reveal: sections fade/slide in when they enter the viewport.
  useEffect(() => {
    const els = Array.from(document.querySelectorAll('.landing-reveal'));
    if (typeof IntersectionObserver === 'undefined') {
      els.forEach(el => el.classList.add('is-visible'));
      return;
    }
    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    els.forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // Interactive salary calculator (same simplified rules as the Payroll page).
  const [basic, setBasic] = useState(45000);
  const [hra, setHra] = useState(18000);
  const [conveyance, setConveyance] = useState(3000);
  const [specialAllowance, setSpecialAllowance] = useState(10000);
  const [paidDays, setPaidDays] = useState(21);
  const workingDays = 21;

  const ratio = paidDays / workingDays;
  const round = Math.round;
  const basicPaid = round(basic * ratio);
  const hraPaid = round(hra * ratio);
  const conveyancePaid = round(conveyance * ratio);
  const specialPaid = round(specialAllowance * ratio);
  const gross = basicPaid + hraPaid + conveyancePaid + specialPaid;
  const pf = round(Math.min(basicPaid, 15000) * 0.12);
  const esi = gross > 0 && gross <= 21000 ? round(gross * 0.0075) : 0;
  const pt = gross >= 10000 ? 200 : 0;
  const annual = gross * 12;
  let annualTax = 0;
  if (annual > 1200000) annualTax = 90000 + (annual - 1200000) * 0.2;
  else if (annual > 900000) annualTax = 45000 + (annual - 900000) * 0.15;
  else if (annual > 600000) annualTax = 15000 + (annual - 600000) * 0.1;
  else if (annual > 300000) annualTax = (annual - 300000) * 0.05;
  const tds = round(annualTax / 12);
  const netPay = gross - pf - esi - pt - tds;
  const inr = (n: number) => '₹' + n.toLocaleString('en-IN');

  return (
    <div className="landing-page">
      <header className="landing-nav">
        <div className="landing-container landing-nav-inner">
          <span className="landing-brand">
            <img src="/logo.svg" alt="" className="landing-logo landing-logo-img" />
            HRMS Practice
          </span>
          <nav className="landing-links" aria-label="Landing page">
            <ThemeToggle />
            <a href="#features">Features</a>
            <a href="#how">How it works</a>
            <a href="#demo">Demo accounts</a>
            <Link to="/login" className="btn btn-primary btn-sm">Login</Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="landing-container landing-hero">
          <div>
            <p className="landing-eyebrow">My practice project</p>
            <h1>Employees, attendance, leave and payroll — in one small app.</h1>
            <p className="landing-lede">
              I built this HRMS while learning React and TypeScript. Admins manage roles and
              permissions, managers approve leave, and employees can see their own attendance,
              leave requests and payslip.
            </p>
            <div className="landing-actions">
              <Link to="/login" className="btn btn-primary">Login to the app</Link>
              <a href="#how" className="btn btn-secondary">See how it works</a>
            </div>
          </div>

          <div className="landing-preview" aria-label="Preview of the payroll page">
            <div className="landing-preview-head">
              <span className="landing-dot landing-dot-red" aria-hidden="true" />
              <span className="landing-dot landing-dot-amber" aria-hidden="true" />
              <span className="landing-dot landing-dot-green" aria-hidden="true" />
              <span className="landing-preview-title">Payroll — November 2026</span>
            </div>
            {PREVIEW_ROWS.map(row => (
              <div className="landing-preview-row" key={row.name}>
                <span className="landing-avatar" aria-hidden="true">{row.initials}</span>
                <span>
                  <strong>{row.name}</strong>
                  <span className="landing-preview-detail">{row.detail}</span>
                </span>
                <span className="landing-preview-amount">{row.amount}</span>
              </div>
            ))}
            <p className="landing-preview-foot">Net pay after PF, ESI, PT and TDS</p>
          </div>
        </section>

        <section id="features" className="landing-section landing-section-alt">
          <div className="landing-container landing-reveal">
            <h2>What’s inside</h2>
            <p className="landing-section-sub">Four modules, one login. Each role only sees what it’s allowed to.</p>
            <div className="landing-features">
              {FEATURES.map(feature => (
                <article className="landing-card" key={feature.title}>
                  <span className="landing-icon">{feature.icon}</span>
                  <h3>{feature.title}</h3>
                  <p>{feature.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="how" className="landing-section">
          <div className="landing-container landing-reveal">
            <h2>How it works</h2>
            <div className="landing-steps">
              <div className="landing-step">
                <span className="landing-step-num">1</span>
                <h3>Login with a demo account</h3>
                <p>Admin, manager and employee accounts are seeded — pick one below and you’re in.</p>
              </div>
              <div className="landing-step">
                <span className="landing-step-num">2</span>
                <h3>Admin sets who can do what</h3>
                <p>Roles and permissions are managed from the Access Control page. Changes apply on the next request, no re-login needed.</p>
              </div>
              <div className="landing-step">
                <span className="landing-step-num">3</span>
                <h3>Day-to-day work</h3>
                <p>Attendance is marked, leave is applied and approved, and payroll for the month is calculated from paid days.</p>
              </div>
            </div>
          </div>
        </section>

        <section id="calculator" className="landing-section landing-section-alt">
          <div className="landing-container landing-reveal">
            <h2>Try the salary calculator</h2>
            <p className="landing-section-sub">
              Same simplified rules as the Payroll page: salary prorated by paid days,
              PF 12% (capped), ESI up to ₹21,000 gross, PT ₹200, slab TDS.
            </p>
            <div className="landing-card landing-calc">
              <div className="landing-calc-controls">
                <div className="landing-calc-field">
                  <label htmlFor="calc-basic">
                    Basic salary <output>{inr(basic)}</output>
                  </label>
                  <input id="calc-basic" type="range" min="0" max="100000" step="500" className="landing-calc-range"
                    value={basic} onChange={e => setBasic(Number(e.target.value))} />
                </div>
                <div className="landing-calc-field">
                  <label htmlFor="calc-hra">
                    HRA <output>{inr(hra)}</output>
                  </label>
                  <input id="calc-hra" type="range" min="0" max="50000" step="500" className="landing-calc-range"
                    value={hra} onChange={e => setHra(Number(e.target.value))} />
                </div>
                <div className="landing-calc-field">
                  <label htmlFor="calc-conveyance">
                    Conveyance <output>{inr(conveyance)}</output>
                  </label>
                  <input id="calc-conveyance" type="range" min="0" max="10000" step="250" className="landing-calc-range"
                    value={conveyance} onChange={e => setConveyance(Number(e.target.value))} />
                </div>
                <div className="landing-calc-field">
                  <label htmlFor="calc-special">
                    Special allowance <output>{inr(specialAllowance)}</output>
                  </label>
                  <input id="calc-special" type="range" min="0" max="50000" step="500" className="landing-calc-range"
                    value={specialAllowance} onChange={e => setSpecialAllowance(Number(e.target.value))} />
                </div>
                <div className="landing-calc-field">
                  <label htmlFor="calc-days">
                    Paid days <output>{paidDays} / {workingDays}</output>
                  </label>
                  <input id="calc-days" type="range" min="0" max="21" step="0.5" className="landing-calc-range"
                    value={paidDays} onChange={e => setPaidDays(Number(e.target.value))} />
                </div>
              </div>
              <div className="landing-calc-results" aria-live="polite">
                <div className="landing-calc-row"><span>Gross pay</span><strong>{inr(gross)}</strong></div>
                <div className="landing-calc-row"><span>PF</span><span>− {inr(pf)}</span></div>
                <div className="landing-calc-row"><span>ESI</span><span>− {inr(esi)}</span></div>
                <div className="landing-calc-row"><span>Professional tax</span><span>− {inr(pt)}</span></div>
                <div className="landing-calc-row"><span>TDS</span><span>− {inr(tds)}</span></div>
                <div className="landing-calc-row landing-calc-net-row"><span>Net pay</span><span className="landing-calc-net">{inr(netPay)}</span></div>
              </div>
            </div>
          </div>
        </section>

        <section id="demo" className="landing-section">
          <div className="landing-container landing-reveal">
            <h2>Demo accounts</h2>
            <p className="landing-section-sub">Seeded logins you can use straight away.</p>
            <div className="landing-accounts">
              {DEMO_ACCOUNTS.map(account => (
                <div className="landing-account-row" key={account.email}>
                  <code>{account.email}</code>
                  <code>{account.password}</code>
                  <span className="badge badge-secondary">{account.role}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-container landing-footer-inner">
          <span>Built for learning React + TypeScript. Backend is a small mock API with JSON files instead of a database.</span>
          <Link to="/login">Login</Link>
        </div>
      </footer>
    </div>
  );
}
