import { TSMigrationGenerator } from '@mikro-orm/migrations';
import microOrmConfigDev from "./lib/db-config/src/lib/mikro-orm-dev.config";

const microOrmConfig = microOrmConfigDev
microOrmConfig.migrations = {
  tableName: '_mikro_orm_migrations', // name of database table with log of executed transactions
  path: './dist/lib/migration', // path to the folder with migrations
  pathTs: './lib/migrations/src/lib', // path to the folder with TS migrations (if used, we should put path to compiled files in `path`)
  glob: '!(*.d).{js,ts}', // how to match migration_old files (all .js and .ts files, but not .d.ts)
  transactional: true, // wrap each migration_old in a transaction
  disableForeignKeys: true, // wrap statements with `set foreign_key_checks = 0` or equivalent
  allOrNothing: true, // wrap all migrations in master transaction
  dropTables: true, // allow to disable table dropping
  safe: false, // allow to disable table and column dropping
  snapshot: true, // save snapshot when creating new migrations
  emit: 'ts', // migration_old generation mode
  generator: TSMigrationGenerator, // migration_old generator, e.g. to allow custom formatting
}
export default  microOrmConfig
