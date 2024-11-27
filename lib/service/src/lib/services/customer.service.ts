import {Injectable} from "@nestjs/common";

import {EntityManager, wrap} from "@mikro-orm/postgresql";
import {CompanyDepartment, CompanyDepartmentAccount, Customer, UserEntity, Requisite} from "../entity";

@Injectable()
export class CustomerService {
  constructor(private readonly em: EntityManager) {
  }

  async findCompanyDepartment(account: Customer): Promise<CompanyDepartment | null> {
    // const comDepAccountRepo = this.em.getRepository(CompanyDepartmentAccount);
    // const linkAccount = await comDepAccountRepo.findOne(
    //   {account},
    //   {populate: ['companyDepartment.company', 'companyDepartment.responsible.customer']},
    // );
    // if (linkAccount) {
    //   return await linkAccount.companyDepartment.load();
    // }
    return null;
  }

  async findUserResponsible(account: Customer): Promise<UserEntity | null> {
    const comDep = await this.findCompanyDepartment(account);
    const user = await comDep?.responsible?.load();
    return user ? user : null;
  }


  async findContractorDefault(account: Customer): Promise<Requisite | null> {

    if (account.defaultRequisiteId) {
      return this.em.getRepository(Requisite).findOne(account.defaultRequisiteId)
    }
    // else{
    //   const comDep = await this.findCompanyDepartment(account);
    // }

    return null


  }

}
