import { Injectable } from '@angular/core';
import {
  EntityCollectionServiceBase,
  EntityCollectionServiceElementsFactory
} from '@ngrx/data';

@Injectable({ providedIn: 'root' })
export class UserExtDataService extends EntityCollectionServiceBase<any> {
  // EntityCollectionServiceBase для получения записей из entityCache

  // TODO: нужен ли?
  constructor(serviceElementsFactory: EntityCollectionServiceElementsFactory) {
    super('UserExt', serviceElementsFactory);
  }
}
