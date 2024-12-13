import {Injectable} from '@nestjs/common';
import {EntityManager, EntityRepository, FindOptions} from '@mikro-orm/postgresql';
import {InjectRepository} from "@mikro-orm/nestjs";
import {OfferEntity} from "../testEntity/offer.entity";
import {ProductEntity} from "../testEntity/product.entity";
import {PartnerMapEntity} from "../testEntity/partner-map.entity";
import {DiscountBrandEntity} from "../entity/discount-brand.entity";
import {AccountEntity} from "../entity/account.entity";
import {OfferQb} from "../offer/offer-qb.service";


@Injectable()
export class ProductService {
  constructor(
    private readonly em: EntityManager,
    @InjectRepository(ProductEntity) private productRepo: EntityRepository<ProductEntity>,
    @InjectRepository(OfferEntity) private offerRepo: EntityRepository<OfferEntity>,
    @InjectRepository(PartnerMapEntity) private partnerMapRepo: EntityRepository<PartnerMapEntity>,
    @InjectRepository(DiscountBrandEntity) private discountBrandRepo: EntityRepository<DiscountBrandEntity>,
    @InjectRepository(AccountEntity) private accountRepo: EntityRepository<AccountEntity>,
    private offerQb: OfferQb
  ) {
  }

  async offersActualByProduct(product: ProductEntity) {
    const crosses = await this.crosses(product);
    const qb = this.offerQb.filter({
      productIds: crosses.map(c => c.id),
      inSale: true
    });
    qb.select('id');
    return qb.getResult()
  }

  async crosses(product: ProductEntity | number, options?: FindOptions<ProductEntity, never, "id", never>) {
    if (typeof product === 'number') {
      product = await this.productRepo.findOneOrFail(product)
    }
    if (product.crossGroup) {
      return this.productRepo.find({crossGroup: {products: product}}, {...options})
    }
    return this.productRepo.find({crossGroup: {products: product}}, {...options})
  }


}
