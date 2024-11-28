import {Entity, OptionalProps, PrimaryKey, Property} from '@mikro-orm/core';
import {User} from "@ets/types";

@Entity({schema: 'mngr', tableName: 'user'})
export class UserEntity implements User {
  [OptionalProps]?: 'active' | 'showInListManager' | 'showInMonitor';

  @PrimaryKey()
  id!: number;

  // @ManyToOne({
  //     entity: () => Customer, nullable:
  //       true
  //     ,
  //     ref: true
  //   }
  // )
  // customer ?: Ref<Customer>;

  @Property({length: 30, nullable: true})
  name?: string | null;

  // @ManyToOne({entity: () => Partner, nullable: true, ref: true})
  // partner ?: Ref<Partner>;

  @Property({length: 30, nullable: true})
  secondName?: string | null;

  @Property({length: 30, nullable: true})
  lastName?: string | null;

  // @Property({length: 50, nullable: true})
  // position: string | null;

  @Property({default: true})
  active?: boolean = true;
  //
  // @ManyToOne({entity: () => Department, nullable: true, ref: true})
  // department ?: Ref<Department>;
  //
  // @Property({default: false})
  // showInListManager
  //   :
  //   boolean = false;
  //
  // @Property({length: 30, nullable: true})
  // phoneWork ?: string;
  //
  // @Property({length: 100, nullable: true})
  // email ?: string;
  //
  // @Property({length: 100, nullable: true})
  // skype ?: string;
  //
  // @Property({length: 100, nullable: true})
  // icq ?: string;
  //
  // @Property({fieldName: 'name_1c', length: 100, nullable: true})
  // name1c ?: string;
  //
  // @Property({columnType: 'numeric', nullable: true})
  // salesPlan ?: string;
  //
  // @Property({nullable: true})
  // regionId ?: number;
  //
  // @Property({length: 150, nullable: true})
  // userLoginWestcall ?: string;
  //
  // @Property({length: 50, nullable: true})
  // appLogin ?: string;
  //
  // @Property({length: 150, nullable: true})
  // userLoginBeeline ?: string;
  //
  // @Property({nullable: true})
  // reanimated ?: number;
  //
  // @Property({nullable: true})
  // canRecieveCall ?: boolean;
  //
  // @ManyToOne({entity: () => Division, nullable: true, ref: true})
  // division ?: Ref<Division>;
  //
  // @Property({length: 255, nullable: true})
  // redmineLogin ?: string;
  //
  // @Property({length: 255, nullable: true})
  // redminePassword ?: string;
  //
  // @Property({nullable: true})
  // bxId ?: number;
  //
  // @Property({nullable: true, default: false})
  // visibleInContacts ?: boolean = false;
  //
  // @Property({fieldName: 'employee_1c', columnType: 'bpchar', length: 10, nullable: true})
  // employee1c ?: unknown;
  //
  // @Property({default: false})
  // showInMonitor
  //   :
  //   boolean = false;
  //
  // @Property({columnType: 'numeric', nullable: true})
  // salary ?: string;
  //
  // @Property({nullable: true})
  // asterExt ?: number;
  //
  // @Property({length: 30, nullable: true})
  // mobilePhone ?: string;
  //
  // /** Fiction */
  // role: UserRole;
}

// export enum UserRole {
//   /**@description  Может и клиент и сотрудник, при этом customer заполнен всегда (может быть сотрудник под кастомером), а user не обязательный параметр. */
//   Customer = 'Customer',
//   /**@description Только пользователь, и customer и user заполнены инфой о сотруднике*/
//   User = 'User',
//   /**@description Только определенный user*/
//   Administrator = 'Administrator',
// }
