import {Injectable} from "@nestjs/common";
import {EntityManager, QueryBuilder} from '@mikro-orm/postgresql';
import {ClientEntity} from "../entity/client.entity";


@Injectable()
export class ClientQb {
  qb: QueryBuilder<ClientEntity>

  constructor(private readonly em: EntityManager) {

  }

  create() {
    this.qb = this.em.createQueryBuilder(ClientEntity);
    return this
  }

  noRealizationPeriod(period: { start: Date, end: Date }) {

    const qb = this.em.createQueryBuilder(ClientEntity, 'client')

    return qb.select('id')
      .leftJoin('client.clientContractors', 'clientContractors')
      .leftJoin('clientContractors.contractor', 'contractor')
      .leftJoin('contractor.realizations', 'realizations', {
        period: {
          $gte: period.start,
          $lte: period.end
        }
      }).groupBy('id').having('count(realizations.id)=0')


    //.andWhere('realizations.id is null')

    return this.qb
  }

  hasRealizationPeriod(period: { start: Date, end: Date }) {

    const qb = this.em.createQueryBuilder(ClientEntity, 'client')

    return qb.select('id')
      .leftJoin('client.clientContractors', 'clientContractors')
      .leftJoin('clientContractors.contractor', 'contractor')
      .leftJoin('contractor.realizations', 'realizations2', {
        period: {
          $gte: period.start,
          $lte: period.end
        }
      }).groupBy('id').having('count(realizations2.id)>0')

    return this.qb
  }


}

