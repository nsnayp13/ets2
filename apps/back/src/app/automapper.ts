import {EntityClass} from "@mikro-orm/core";
import {UserExtEntity} from "./service/user-ext/user-ext.entity";

export class Automapper<E> {


  toEntity(dto: any, entity: any) {
    console.log('OLOLOL')
    console.log(entity)
    console.log(Object.getOwnPropertyNames(entity))
  }

}


const a = new Automapper()
a.toEntity({userId: 1}, new UserExtEntity())
