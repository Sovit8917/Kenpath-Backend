const { PrismaClient } = require('@prisma/client');

function createPrisma(databaseUrl) {
  return new PrismaClient({ datasourceUrl: databaseUrl });
}

module.exports = { createPrisma };
