import { Observable } from 'rxjs';
import { Injectable } from '@angular/core';
import { EntityCollectionService, EntityServices } from '@ngrx/data';
// import { <%= className %>Response } from '@ets/types'; // Добавить тип

interface <%= className %>Response {
  [key: string]: any;
}


@Injectable({
  providedIn: 'root',
})
export class <%= className %>Facade {
  public <%= name %>DataEntities$!: Observable< Partial< <%= className %>Response[]> >;
  private <%= name %>DataService: EntityCollectionService<Partial< <%= className %>Response> >;

  constructor(entityServices: EntityServices) {
    this.<%= name %>DataService = entityServices.getEntityCollectionService('<%= className %>');
    this.<%= name %>DataEntities$ = this.<%= name %>DataService.entities$;
  }

  public get<%= className %>Data() {
    this.<%= name %>DataService.getAll();

    console.log("this.<%= name %>DataService", this.<%= name %>DataService)
    console.log("this.<%= name %>DataEntities$", this.<%= name %>DataEntities$)
  }

  // Добавить тип
  // public add(entity: any) {
  //   this.<%= name %>DataService.add(entity);
  // }
}

