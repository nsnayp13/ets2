import {ReflectMetadataProvider} from '@mikro-orm/core';
import {PostgreSqlDriver} from '@mikro-orm/postgresql';
import {Product, ProductShortName, YaDirectAds} from '@ets/service';
import {MikroOrmModuleSyncOptions} from "@mikro-orm/nestjs";
import { UserExtEntity } from '../../../service/src/lib/entity';


export const microOrmConfigProd: MikroOrmModuleSyncOptions = {
  name: 'db11',
  driver: PostgreSqlDriver,
  host: '10.0.30.11',
  port: 5432,
  user: 'postgres',
  password: 'Ec5bD2k',
  dbName: 'etsgroup',
  entities: [Product, ProductShortName, YaDirectAds, UserExtEntity],
  forceUtcTimezone: true,
  timezone: '+03:00',
  pool: {
    min: 0,
    max: 50,
  },
  metadataProvider: ReflectMetadataProvider,
  debug: true
};

export default microOrmConfigProd;
