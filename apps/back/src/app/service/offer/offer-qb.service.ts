import {Injectable} from "@nestjs/common";
import {EntityManager, QBFilterQuery, QueryBuilder} from '@mikro-orm/postgresql';
import {OfferEntity} from "../testEntity/offer.entity";
import {OfferFilterType} from "./offer-filter.type";


@Injectable()
export class OfferQb {
    qb: QueryBuilder<OfferEntity>

    constructor(private readonly em: EntityManager) {

    }

    create() {
        this.qb = this.em.createQueryBuilder(OfferEntity);
        return this
    }

    filter(filter: OfferFilterType) {
        //const qb = this.em.createQueryBuilder(OfferEntity);
        const where: QBFilterQuery<OfferEntity> = {} as QBFilterQuery<OfferEntity>
        if (filter.ids && filter.ids.length > 0) {
            where.id = {$in: filter.ids}
            //qb.andWhere({id: {$in: filter.ids}});
        }
        if (filter.productIds && filter.productIds.length > 0) {
            where.product = {id: {$in: filter.productIds}}
            //qb.andWhere({product: {id: {$in: filter.productIds}}});
        }
        if (filter.crossGroupIdOld) {
            where.product = {crossGroupIdOld: filter.crossGroupIdOld}
            //qb.andWhere({id: {$in: filter.ids}});
        }
        if (filter.brandIds && filter.brandIds.length > 0) {
            where.product = {brand: {id: {$in: filter.brandIds}}}
            //qb.andWhere({product: {brand: {id: {$in: filter.brandIds}}}});
        }
        if (filter.priceListIds && filter.priceListIds.length > 0) {
            where.priceList = {id: {$in: filter.priceListIds}}
            //qb.andWhere({priceList: {id: {$in: filter.priceListIds}}});
        }
        if (filter.priceListActive !== undefined) {
            where.priceList = {status: filter.priceListActive === true ? 'Wk' : 'Ch'}
            // qb.andWhere({priceList: {status: filter.priceListActive === true ? 'Wk' : 'Ch'}});
        }
        if (filter.inSale !== undefined) {
            where.isActual = filter.inSale;
            where.rest = {$gt: 0};
            where.priceList = {status: 'Wk'}
            //qb.andWhere({isActual: filter.inSale, rest: {$gt: 0}, priceList: {status: 'Wk'}});
        }
        console.log(where)
        this.qb.where({...where})

        return this.qb;
    }

}

