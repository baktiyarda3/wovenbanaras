import { PrismaClient } from '@prisma/client';

export class DatabaseUnavailableError extends Error {
  code = 'DATABASE_UNAVAILABLE';
  statusCode = 503;

  constructor(message = 'MySQL database is not connected or unavailable. Please configure DATABASE_URL or complete setup at /install.') {
    super(message);
    this.name = 'DatabaseUnavailableError';
  }
}

export function isDbConnectionError(err: any): boolean {
  if (!err) return false;
  if (err instanceof DatabaseUnavailableError || err.code === 'DATABASE_UNAVAILABLE') {
    return true;
  }
  const msg = String(err.message || err);
  const name = String(err.name || '');
  const code = String(err.code || '');
  return (
    name.includes('PrismaClientInitializationError') ||
    name.includes('PrismaClientRustPanicError') ||
    ['P1000', 'P1001', 'P1002', 'P1003', 'P1008', 'P1010', 'P1011', 'P1012', 'P1013', 'P1014', 'P1015', 'P1016', 'P1017'].includes(code) ||
    msg.includes("Can't reach database server") ||
    msg.includes('ECONNREFUSED') ||
    msg.includes('ENOTFOUND') ||
    msg.includes('ETIMEDOUT') ||
    msg.includes('Environment variable not found: DATABASE_URL') ||
    msg.includes('Error validating datasource') ||
    msg.includes('the URL must start with the protocol')
  );
}

function buildPrismaClient(databaseUrl?: string): PrismaClient {
  const url = databaseUrl !== undefined ? databaseUrl : process.env.DATABASE_URL;
  if (url && url.trim() !== '') {
    return new PrismaClient({
      datasources: {
        db: { url: url.trim() },
      },
    });
  }
  return new PrismaClient();
}

let rawPrisma: PrismaClient = buildPrismaClient();

function assertDatabaseConfigured() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl || dbUrl.trim() === '' || !dbUrl.trim().startsWith('mysql://')) {
    throw new DatabaseUnavailableError(
      'MySQL database is not configured (DATABASE_URL missing or invalid). Please complete the installation wizard at /install.'
    );
  }
}

export async function reloadPrismaClient(newDatabaseUrl?: string): Promise<void> {
  if (newDatabaseUrl !== undefined) {
    process.env.DATABASE_URL = newDatabaseUrl;
  }

  try {
    await rawPrisma.$disconnect();
  } catch {
    // Ignore disconnect failures on an uninitialized client
  }

  rawPrisma = buildPrismaClient(newDatabaseUrl);
  assertDatabaseConfigured();
  await rawPrisma.$connect();
  await rawPrisma.$queryRaw`SELECT 1`;
}

function wrapModelMethod(getModel: () => any, prop: string | symbol) {
  return async function (...args: any[]) {
    assertDatabaseConfigured();
    const target = getModel();
    const originalMethod = target?.[prop];
    if (typeof originalMethod !== 'function') {
      throw new Error(`Prisma method ${String(prop)} is not available`);
    }

    try {
      return await originalMethod.apply(target, args);
    } catch (err: any) {
      if (isDbConnectionError(err)) {
        throw new DatabaseUnavailableError(
          `MySQL database is unavailable: ${err.message || 'Connection failed'}`
        );
      }
      throw err;
    }
  };
}

function createModelProxy(modelName: string) {
  return new Proxy(
    {},
    {
      get(_target, prop) {
        const model = (rawPrisma as any)[modelName];
        if (!model) return undefined;
        const val = model[prop];
        if (typeof val === 'function') {
          return wrapModelMethod(() => (rawPrisma as any)[modelName], prop);
        }
        return val;
      },
    }
  );
}

const modelProxyCache = new Map<string, any>();

export const prisma = new Proxy({} as any, {
  get(_target, prop: string | symbol) {
    if (typeof prop === 'string') {
      if (prop.startsWith('$')) {
        const clientMethod = (rawPrisma as any)[prop];
        if (typeof clientMethod === 'function') {
          return async (...args: any[]) => {
            if (prop !== '$disconnect') {
              assertDatabaseConfigured();
            }
            try {
              return await (rawPrisma as any)[prop](...args);
            } catch (err: any) {
              if (isDbConnectionError(err)) {
                throw new DatabaseUnavailableError(
                  `MySQL database is unavailable: ${err.message || 'Connection failed'}`
                );
              }
              throw err;
            }
          };
        }
        return clientMethod;
      }

      if (prop in rawPrisma && typeof (rawPrisma as any)[prop] === 'object' && (rawPrisma as any)[prop] !== null) {
        if (!modelProxyCache.has(prop)) {
          modelProxyCache.set(prop, createModelProxy(prop));
        }
        return modelProxyCache.get(prop);
      }
    }

    const value = Reflect.get(rawPrisma as any, prop, rawPrisma);
    if (typeof value === 'function') {
      return value.bind(rawPrisma);
    }
    return value;
  },
}) as unknown as PrismaClient;

// Polyfill global prisma instance
(globalThis as any).prisma = prisma;
