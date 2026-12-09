// FR-02, FR-32 | AT-02–AT-05 | UML: AdministratorAccount, Administrator Account Store.
const { PrismaClient } = require('@prisma/client');
const { randomBytes, scryptSync } = require('node:crypto');

async function seed() {
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!password || password === '<set-in-environment>') {
    throw new Error('Set SEED_ADMIN_PASSWORD in the environment.');
  }
  const account = process.env.SEED_ADMIN_ACCOUNT || 'fictional-admin';
  const salt = randomBytes(16).toString('hex');
  const passwordCredential = `${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
  const prisma = new PrismaClient(process.env.DATABASE_URL
    ? { datasources: { db: { url: process.env.DATABASE_URL } } }
    : {});
  try {
    await prisma.administratorAccount.upsert({
      where: { account },
      create: { account, passwordCredential },
      update: {},
    });
  } finally {
    await prisma.$disconnect();
  }
}

seed().catch((error) => {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
});
