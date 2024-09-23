import {Options, ReflectMetadataProvider} from '@mikro-orm/core';
import {Migrator, TSMigrationGenerator} from '@mikro-orm/migrations';
import {PostgreSqlDriver} from '@mikro-orm/postgresql';
import {ProductShortName} from '@ets/service';
import {MikroOrmModuleSyncOptions} from "@mikro-orm/nestjs";
import path from "path";
import * as process from "process";
import * as dotenv from 'dotenv'


const envPath = process.env.LOCAL_ROOT_PATH ? path.join(process.env.LOCAL_ROOT_PATH, '.env') : '.env';
dotenv.config({path: envPath, override: true});

console.log(envPath);

/* @description ТОЛЬКО ДЛЯ ЛОКАЛЬНОЙ РАЗРАБОТКИ */
export const microOrmConfigDev: MikroOrmModuleSyncOptions = {
  extensions: [Migrator],
  driver: PostgreSqlDriver,
  host: process.env.CFG_DB_HOST,
  port: Number(process.env.CFG_DB_PORT) ?? 5432,
  user: process.env.CFG_DB_USERNAME,
  password: process.env.CFG_DB_PASSWORD,
  dbName: process.env.CFG_DB_DATABASE,
  entities: [ProductShortName],
  forceUtcTimezone: true,
  timezone: '+03:00',
  pool: {
    min: 0,
    max: 50,
  },
  metadataProvider: ReflectMetadataProvider,

  migrations: {
    tableName: 'mikro_orm_migrations_ets', // name of database table with log of executed transactions
    //path: './dist/migration', // path to the folder with migrations
    pathTs: process.env.LOCAL_ROOT_PATH ? path.join(process.env.LOCAL_ROOT_PATH, '/lib/migrations/src/lib/migrations') : '../../../.env', // path to the folder with TS migrations (if used, we should put path to compiled files in `path`)
    glob: '!(*.d).{js,ts}', // how to match migration files (all .js and .ts files, but not .d.ts)
    transactional: true, // wrap each migration in a transaction
    disableForeignKeys: true, // wrap statements with `set foreign_key_checks = 0` or equivalent
    allOrNothing: true, // wrap all migrations in master transaction
    dropTables: true, // allow to disable table dropping
    safe: true, // allow to disable table and column dropping
    snapshot: true, // save snapshot when creating new migrations
    emit: 'ts', // migration generation mode
    generator: TSMigrationGenerator, // migration generator, e.g. to allow custom formatting
  },
  // seeder: {
  //   path: './dist/seeder',
  //   pathTs: './src/seeder',
  //   glob: '!(*.d).{js,ts}',
  //   emit: 'ts',
  //   defaultSeeder: 'DatabaseSeeder',
  //   fileName: (className: string) => className,
  // },
  debug: true//config.env === 'development',
};


export default microOrmConfigDev;
