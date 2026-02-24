import { drizzle, type PgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "@/db/schema";

const globalForDb = globalThis as unknown as {
	db?: PgDatabase<typeof schema>;
	pool?: Pool;
	dbRead?: PgDatabase<typeof schema>;
	poolRead?: Pool;
};

let _db: PgDatabase<typeof schema> | undefined;
let _pool: Pool | undefined;
let _dbRead: PgDatabase<typeof schema> | undefined;
let _poolRead: Pool | undefined;

function getDb() {
	if (_db) return _db;

	const { DATABASE_URL } = process.env;

	if (!DATABASE_URL) {
		throw new Error("DATABASE_URL env variable is not set");
	}

	_pool = globalForDb.pool ?? new Pool({ connectionString: DATABASE_URL });
	_db = globalForDb.db ?? drizzle(_pool, { schema });

	if (process.env.NODE_ENV !== "production") {
		globalForDb.pool = _pool;
		globalForDb.db = _db;
	}

	return _db;
}

function getDbRead() {
	if (_dbRead) return _dbRead;

	const url =
		process.env.DATABASE_READ_URL ?? process.env.DATABASE_URL;

	if (!url) {
		throw new Error("DATABASE_URL env variable is not set");
	}

	_poolRead = globalForDb.poolRead ?? new Pool({ connectionString: url });
	_dbRead = globalForDb.dbRead ?? drizzle(_poolRead, { schema });

	if (process.env.NODE_ENV !== "production") {
		globalForDb.poolRead = _poolRead;
		globalForDb.dbRead = _dbRead;
	}

	return _dbRead;
}

export const db = new Proxy({} as PgDatabase<typeof schema>, {
	get(_, prop) {
		return Reflect.get(getDb(), prop);
	},
});

export const dbRead = new Proxy({} as PgDatabase<typeof schema>, {
	get(_, prop) {
		return Reflect.get(getDbRead(), prop);
	},
});

export { schema };
