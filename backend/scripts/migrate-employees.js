// CONCEPT: Data Migration Script
// What it does: Converts legacy employee records from a string `department` field
// (e.g. "Engineering") to a normalized `departmentId` foreign key (e.g. 1).
// Why we use it: IDs are stable references — renaming a department never requires
// touching employees, and validation can check the ID actually exists.
//
// PRODUCTION vs JSON FILES:
// In PostgreSQL this would be an ALTER TABLE + UPDATE inside a transaction:
//   BEGIN; UPDATE employees SET department_id = ...; COMMIT;
// Transactions guarantee all-or-nothing. JSON files have no transactions, so we
// emulate one with the "validate all first, then write" pattern below, plus a
// timestamped backup that lets us restore if anything goes wrong mid-write.

import fs from 'fs/promises';
import path from 'path';

const DATA_DIR = path.resolve('data');
const BACKUP_DIR = path.resolve('backups');

async function readJson(filename) {
  const content = await fs.readFile(path.join(DATA_DIR, filename), 'utf-8');
  return JSON.parse(content);
}

async function main() {
  const employees = await readJson('employees.json');
  const departments = await readJson('departments.json');

  // CONCEPT: Idempotency
  // What it does: Makes the script safe to run multiple times without side effects.
  // Why we use it: If the migration already ran (or partially ran), running again
  // should detect that and do nothing instead of corrupting data.
  const alreadyMigrated = employees.every(e => e.departmentId !== undefined);
  if (alreadyMigrated) {
    console.log(`All ${employees.length} employees already have departmentId. Nothing to do.`);
    return;
  }

  // Case-insensitive name -> id lookup. "engineering", "ENGINEERING" and
  // "Engineering" should all resolve to the same department id.
  const deptIdByName = new Map(
    departments.map(d => [d.name.toLowerCase(), d.id])
  );

  // CONCEPT: Validate-All-Then-Write (transaction substitute)
  // What it does: First map and validate EVERY record into a new array.
  // Why we use it: If any single record is unfixable, we abort BEFORE writing
  // anything, so the data files never end up half-migrated.
  const migrated = [];
  const errors = [];

  for (const emp of employees) {
    if (emp.departmentId !== undefined) {
      // Mixed state: keep existing departmentId, just drop the old name field.
      migrated.push({ ...emp });
      continue;
    }
    const id = deptIdByName.get(String(emp.department).toLowerCase());
    if (id === undefined) {
      errors.push(`Employee #${emp.id} (${emp.name}) has unknown department "${emp.department}"`);
      continue;
    }
    const { department, ...rest } = emp; // strip legacy name field
    migrated.push({ ...rest, departmentId: id });
  }

  if (errors.length > 0) {
    console.error('Migration aborted — nothing was written. Fix these and re-run:');
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }

  // Timestamped backup before touching the file.
  await fs.mkdir(BACKUP_DIR, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = path.join(BACKUP_DIR, `employees-backup-${stamp}.json`);
  await fs.writeFile(backupPath, JSON.stringify(employees, null, 2), 'utf-8');
  console.log(`Backup written: ${backupPath}`);

  await fs.writeFile(path.join(DATA_DIR, 'employees.json'), JSON.stringify(migrated, null, 2), 'utf-8');

  // CONCEPT: Post-write Referential Integrity Check
  // What it does: Re-reads both files from disk and verifies every departmentId
  // points to a real department.
  // Why we use it: Catches silent corruption (partial writes, crashes) immediately.
  const verifyEmployees = await readJson('employees.json');
  const deptIds = new Set(departments.map(d => d.id));
  let ok = true;
  for (const emp of verifyEmployees) {
    if (typeof emp.departmentId !== 'number' || !deptIds.has(emp.departmentId)) {
      console.error(`VERIFICATION FAILED: employee #${emp.id} has invalid departmentId ${JSON.stringify(emp.departmentId)}`);
      ok = false;
    }
  }
  if (!ok) {
    console.error(`Restore from backup if needed: ${backupPath}`);
    process.exit(1);
  }

  console.log(`Migrated ${verifyEmployees.length}/${employees.length} employees. All departmentIds verified.`);
}

main().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
