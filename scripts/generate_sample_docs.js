import fs from 'node:fs/promises';
import path from 'node:path';

const dataDir = path.resolve(process.cwd(), 'data');

const sampleMarkdown = `# Acme Corp HR & Benefits Policy 2026

## 1. Annual Leave & PTO Policy
Acme Corp provides all full-time employees with 25 days of paid annual leave per calendar year. Vacation requests must be submitted at least 2 weeks in advance through the HR portal. Unused vacation days up to 5 days can be carried over into the next calendar year, but must be used before March 31.

## 2. Remote Work & Flexible Hours
Employees may work remotely up to 3 days per week (Tuesday and Thursday are recommended core in-office days). Core collaboration hours are 10:00 AM to 4:00 PM local time. Acme Corp provides a one-time remote home office setup stipend of $750 upon hire.

## 3. Health & Wellness Stipend
Every full-time staff member receives a monthly $150 health and wellness allowance. This covers gym memberships, mental health apps, ergonomic equipment, and fitness classes. Claims are submitted via the expense portal by the last business day of each month.

## 4. Parental & Caregiver Leave
Primary caregivers are eligible for 16 weeks of fully paid parental leave following the birth or adoption of a child. Secondary caregivers receive 8 weeks of fully paid leave. Leave can be taken continuously or in 2-week blocks within the first 12 months.
`;

const sampleHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Acme Engineering Handbook</title>
</head>
<body>
  <h1>Acme Corp Engineering Guidelines</h1>

  <section>
    <h2>Code Review Requirements</h2>
    <p>All pull requests require at least 2 approving reviews before merging into the main branch. Automated CI test suites must pass 100% cleanly. Micro-commits are encouraged, but each commit message must be clear and single-line where mandated.</p>
  </section>

  <section>
    <h2>Deployment Window & Freeze</h2>
    <p>Deployments to production occur automatically via the CI/CD pipeline from Monday through Thursday between 9:00 AM and 3:00 PM EST. Production deployments are strictly frozen on Fridays, weekends, and major statutory holidays unless resolving a Sev-1 incident.</p>
  </section>

  <section>
    <h2>On-Call & Incident Response</h2>
    <p>On-call rotations run weekly from Wednesday 10:00 AM to the following Wednesday 10:00 AM. Sev-1 incidents require acknowledging PagerDuty alerts within 15 minutes. Post-mortem reports must be published within 48 hours in the internal wiki.</p>
  </section>
</body>
</html>
`;

const sampleTxt = `Acme Corp Onboarding & IT Operations Guide

1. Laptop Provisioning & IT Access
New hires receive a standard M3 MacBook Pro or Dell XPS laptop on day 1. Passwords must be updated within 24 hours using Okta SSO. 2FA hardware keys are issued for access to production infrastructure.

2. Expense Reimbursements
Travel and business expenses under $50 do not require pre-approval. Expense reports must include itemized receipts and be submitted via Concur within 30 days of purchase. Alcohol reimbursement is capped at $30 per meal during business travel.

3. Professional Development Budget
Each employee receives an annual learning budget of $1,500 for technical conferences, certifications, books, and courses. Approvals are processed by your direct engineering manager.
`;

async function main() {
  await fs.mkdir(dataDir, { recursive: true });
  await fs.writeFile(path.join(dataDir, 'hr_policy.md'), sampleMarkdown, 'utf-8');
  await fs.writeFile(path.join(dataDir, 'engineering_handbook.html'), sampleHtml, 'utf-8');
  await fs.writeFile(path.join(dataDir, 'onboarding_guide.txt'), sampleTxt, 'utf-8');
  console.log('Sample documents successfully generated in data/');
}

main().catch(console.error);
