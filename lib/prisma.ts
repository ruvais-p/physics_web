import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  prismaUrl?: string;
};

// Next.js reloads .env in development without clearing the global client.
const datasourceUrl = process.env.DATABASE_URL;
export const prisma =
  globalForPrisma.prisma && globalForPrisma.prismaUrl === datasourceUrl
    ? globalForPrisma.prisma
    : new PrismaClient({ datasourceUrl, log: ['error'] });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prismaUrl = datasourceUrl;
  globalForPrisma.prisma = prisma;
}
