import {ReflectMetadataProvider} from '@mikro-orm/core';

import {PostgreSqlDriver} from '@mikro-orm/postgresql';
import {ProductShortName} from '@ets/service';
import {MikroOrmModuleSyncOptions} from "@mikro-orm/nestjs";

import * as process from "process";
import {Migrator, TSMigrationGenerator} from "@mikro-orm/migrations";
import path from "path";


export const microOrmConfigProdMigrations: MikroOrmModuleSyncOptions = {
  extensions: [Migrator],
  name: 'db11',
  driver: PostgreSqlDriver,
  host: '10.0.30.11',
  port: 5432,
  user: 'postgres',
  password: 'Ec5bD2k',
  dbName: 'etsgroup',
  entities: [ProductShortName],
  autoLoadEntities: false,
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
    dropTables: false, // allow to disable table dropping
    safe: true, // allow to disable table and column dropping
    snapshot: true, // save snapshot when creating new migrations
    emit: 'ts', // migration generation mode
    generator: TSMigrationGenerator, // migration generator, e.g. to allow custom formatting,

  },
  debug: true//config.env === 'development',
};


export default microOrmConfigProdMigrations;
