/**
 * Safe Production Cleanup & Audit Script for Uniform Store Management (MongoDB)
 *
 * SAFETY GUARANTEES:
 * - Default mode is 100% READ-ONLY preview (no documents are modified or deleted).
 * - Deletion ONLY runs when explicitly invoked with: --execute
 * - NEVER drops the database.
 * - NEVER deletes collections or indexes (uses deleteMany only).
 * - NEVER deletes the Super Admin account or its credentials.
 * - NEVER deletes AppSetting ("default") or production Role documents.
 *
 * Usage:
 *   Preview (read-only):
 *     node src/scripts/cleanupTestData.js
 *
 *   Execute transactional cleanup only (keeps catalog, roles, settings, Super Admin):
 *     node src/scripts/cleanupTestData.js --execute
 *
 *   Execute including catalog/master config & non-Super-Admin users:
 *     node src/scripts/cleanupTestData.js --execute --include-catalog --delete-non-admin-users
 */

import dotenv from 'dotenv';
import mongoose from 'mongoose';

dotenv.config();

const EXECUTE = process.argv.includes('--execute');
const INCLUDE_CATALOG = process.argv.includes('--include-catalog');
const DELETE_NON_ADMIN_USERS = process.argv.includes('--delete-non-admin-users');

// Optional CLI override: --db=Uniform_Management
const dbArg = process.argv.find((a) => a.startsWith('--db='));
const dbOverride = dbArg ? dbArg.slice(5).trim() : null;

const TRANSACTION_COLLECTIONS = new Set([
  'issues',
  'stockarrivals',
  'stockopenings',
  'manualstockedits',
  'planningscenarios',
  'notes',
  'activitylogs',
]);

const CATALOG_COLLECTIONS = new Set([
  'categories',
  'commonitems',
  'uniformtypes',
  'sizes',
  'categoryuniformmaps',
]);

const ALWAYS_PRESERVED_COLLECTIONS = new Set(['appsettings', 'roles']);

function isSuperAdminUser(u) {
  return (
    u?.roleId === 'role_super_admin' ||
    String(u?.username || '').toLowerCase() === 'superadmin' ||
    u?.id === 'usr_superadmin'
  );
}

async function run() {
  const mongoUri = process.env.MONGODB_URI || '';
  if (!mongoUri || mongoUri.includes('<db_password>') || mongoUri.includes('<REAL_PASSWORD>')) {
    console.error(
      '[ABORT] MONGODB_URI is missing or still contains <db_password> placeholder in backend/.env.'
    );
    process.exit(1);
  }

  console.log(`[MODE] ${EXECUTE ? 'EXECUTE DELETION' : 'READ-ONLY PREVIEW (no data will be changed)'}`);
  if (dbOverride) {
    console.log(`[DB OVERRIDE] Connecting to database: ${dbOverride}`);
  }

  await mongoose.connect(mongoUri, {
    ...(dbOverride ? { dbName: dbOverride } : {}),
    serverSelectionTimeoutMS: 10000,
  });

  const db = mongoose.connection.db;
  console.log(`[CONNECTED] Host: ${mongoose.connection.host} | Database: ${db.databaseName}`);

  const collections = await db.listCollections().toArray();
  collections.sort((a, b) => a.name.localeCompare(b.name));

  console.log('\n=== COLLECTION-WISE AUDIT & DELETION PREVIEW ===');
  const plan = [];

  for (const colInfo of collections) {
    const name = colInfo.name;
    const col = db.collection(name);
    const total = await col.countDocuments();
    const indexes = await col.indexes();

    let action = 'PRESERVE';
    let willDelete = 0;
    let willKeep = total;
    let note = '';

    if (name === 'users') {
      const users = await col.find({}, { projection: { passwordHash: 0 } }).toArray();
      const superAdmins = users.filter(isSuperAdminUser);
      const others = users.filter((u) => !isSuperAdminUser(u));

      if (superAdmins.length === 0) {
        console.warn('[WARNING] No Super Admin user found! Refusing to delete any users for safety.');
        action = 'PRESERVE (SAFETY)';
        willDelete = 0;
        willKeep = total;
        note = 'No Super Admin detected';
      } else if (DELETE_NON_ADMIN_USERS) {
        action = others.length ? 'DELETE NON-ADMIN USERS' : 'PRESERVE';
        willDelete = others.length;
        willKeep = superAdmins.length;
        note = `Keep: ${superAdmins.map((u) => u.username).join(', ')}${others.length ? ` | Delete: ${others.map((u) => u.username).join(', ')}` : ''}`;
      } else {
        action = 'PRESERVE (use --delete-non-admin-users to remove non-admins)';
        willDelete = 0;
        willKeep = total;
        note = `SuperAdmin: ${superAdmins.map((u) => u.username).join(', ')} | Other users: ${others.map((u) => u.username).join(', ') || 'none'}`;
      }
    } else if (ALWAYS_PRESERVED_COLLECTIONS.has(name)) {
      action = 'PRESERVE';
      willDelete = 0;
      willKeep = total;
      note = name === 'roles' ? 'Production roles & permissions' : 'Essential app settings';
    } else if (TRANSACTION_COLLECTIONS.has(name)) {
      action = 'DELETE ALL RECORDS';
      willDelete = total;
      willKeep = 0;
      note = 'Testing/transactional records';
    } else if (CATALOG_COLLECTIONS.has(name)) {
      if (INCLUDE_CATALOG) {
        action = 'DELETE ALL RECORDS';
        willDelete = total;
        willKeep = 0;
        note = 'Catalog/master config (--include-catalog)';
      } else {
        action = 'PRESERVE (use --include-catalog to clear)';
        willDelete = 0;
        willKeep = total;
        note = 'Master uniform/category configuration';
      }
    } else {
      action = 'REVIEW (UNTAGGED)';
      willDelete = 0;
      willKeep = total;
      note = 'Not automatically deleted — inspect manually';
    }

    plan.push({ name, total, willDelete, willKeep, indexes: indexes.length, action, note });
  }

  console.table(
    plan.map((p) => ({
      Collection: p.name,
      Total: p.total,
      WillDelete: p.willDelete,
      WillKeep: p.willKeep,
      Indexes: p.indexes,
      Action: p.action,
    }))
  );

  plan
    .filter((p) => p.note)
    .forEach((p) => console.log(`  - ${p.name}: ${p.note}`));

  if (!EXECUTE) {
    console.log('\n[DRY RUN COMPLETE] No records were deleted. Review the table above before passing --execute.');
    await mongoose.disconnect();
    return;
  }

  console.log('\n=== EXECUTING APPROVED CLEANUP ===');
  for (const p of plan) {
    if (p.willDelete === 0) continue;
    const col = db.collection(p.name);
    if (p.name === 'users') {
      const res = await col.deleteMany({
        roleId: { $ne: 'role_super_admin' },
        username: { $ne: 'superadmin' },
        id: { $ne: 'usr_superadmin' },
      });
      console.log(`[CLEANED] users: deleted ${res.deletedCount} non-Super-Admin user(s).`);
    } else {
      const res = await col.deleteMany({});
      console.log(`[CLEANED] ${p.name}: deleted ${res.deletedCount} document(s).`);
    }
  }

  console.log('\n=== POST-CLEANUP VERIFICATION ===');
  const afterRows = [];
  for (const p of plan) {
    const col = db.collection(p.name);
    const remaining = await col.countDocuments();
    const indexes = await col.indexes();
    afterRows.push({
      Collection: p.name,
      Before: p.total,
      After: remaining,
      IndexesIntact: indexes.length,
    });
  }
  console.table(afterRows);

  // Confirm Super Admin account still exists
  const superAdmin = await db.collection('users').findOne(
    {
      $or: [
        { roleId: 'role_super_admin' },
        { username: 'superadmin' },
        { id: 'usr_superadmin' },
      ],
    },
    { projection: { passwordHash: 0 } }
  );
  if (superAdmin) {
    console.log(`[VERIFIED] Super Admin preserved: username="${superAdmin.username}", roleId="${superAdmin.roleId}", active=${superAdmin.active}`);
  } else {
    console.error('[CRITICAL] Super Admin not found after cleanup!');
  }

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('[ERROR]', err.message);
  process.exit(1);
});
