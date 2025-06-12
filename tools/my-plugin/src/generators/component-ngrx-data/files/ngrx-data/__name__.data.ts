import { Injectable } from '@angular/core';
import {
  EntityCollectionServiceBase,
  EntityCollectionServiceElementsFactory
} from '@ngrx/data';
// import { EntityMetadataMap } from '@ngrx/data';
// import { <%= className %>Response } from '@ets/types';

interface <%= className %>Response {
  [key: string]: any;
}


@Injectable({ providedIn: 'root' })
export class <%= className %>DataService extends EntityCollectionServiceBase<Partial<<%= className %>Response>> {

  constructor(serviceElementsFactory: EntityCollectionServiceElementsFactory) {
    super('<%= className %>', serviceElementsFactory);
  }
}




