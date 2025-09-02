/* eslint-disable @nx/enforce-module-boundaries */
import { Options, ReflectMetadataProvider } from '@mikro-orm/core';
import { Migrator } from '@mikro-orm/migrations';
import { PostgreSqlDriver } from '@mikro-orm/postgresql';
import * as process from 'process';
import * as dotenv from 'dotenv';
import * as path from 'path';
import * as fs from 'fs';
import { ALL_ENTITIES } from '@ets/service';

let envPath = process.env.LOCAL_ROOT_PATH
	? path.join(process.env.LOCAL_ROOT_PATH, '.prod.env')
	: '.prod.env';
if (!fs.existsSync(envPath)) {
	envPath = process.env.LOCAL_ROOT_PATH ? path.join(process.env.LOCAL_ROOT_PATH, '.env') : '.env';
}

dotenv.config({ path: envPath, override: true });

console.log('Environment file:', envPath);
console.log('NODE_ENV:', process.env.NODE_ENV);

/* @description ТОЛЬКО ДЛЯ ЛОКАЛЬНОЙ РАЗРАБОТКИ */
export const microOrmConfigDev: Options = {
	extensions: [Migrator],
	driver: PostgreSqlDriver,
	host: process.env.CFG_DB_HOST,
	port: Number(process.env.CFG_DB_PORT) || 5432,
	user: process.env.CFG_DB_USERNAME,
	password: process.env.CFG_DB_PASSWORD,
	dbName: process.env.CFG_DB_DATABASE,
	// Подключаем сущности напрямую из библиотеки сервиса
	entities: ALL_ENTITIES as any,
	forceUtcTimezone: false,
	timezone: '+03:00',
	pool: {
		min: 0,
		max: 100,
	},
	metadataProvider: ReflectMetadataProvider,
	// seeder: {
	//   path: './dist/seeder',
	//   pathTs: './src/seeder',
	//   glob: '!(*.d).{js,ts}',
	//   emit: 'ts',
	//   defaultSeeder: 'DatabaseSeeder',
	//   fileName: (className: string) => className,
	// },
	debug: process.env.NODE_ENV === 'development',
};

export default microOrmConfigDev;
