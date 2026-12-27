import { PHASE_PRODUCTION_BUILD } from 'next/constants';
import { prisma as database } from '@/lib/prisma';

// Only public reads use the empty states when developing without PostgreSQL.
// Authentication, admin queries and writes always use the regular client.
export const previewWithoutDatabase =
  !process.env.DATABASE_URL?.trim() &&
  (process.env.NODE_ENV === 'development' || process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD);

export const prisma = previewWithoutDatabase
  ? database.$extends({
      query: {
        $allModels: {
          async findMany() { return []; },
          async findFirst() { return null; },
          async findUnique() { return null; },
        },
      },
    })
  : database;
