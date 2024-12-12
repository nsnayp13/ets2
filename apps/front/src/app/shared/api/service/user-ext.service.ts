import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { UserExtResponse } from '@ets/types';
import { DefaultDataService, HttpUrlGenerator, Logger } from '@ngrx/data';

@Injectable({
  providedIn: 'root',
})
export class UserExtService extends DefaultDataService<any> {
  private apiUrl = 'http://localhost:3000/api/user-ext';

  // constructor(
  //   private http: HttpClient,
  //   // serviceElementsFactory: EntityCollectionServiceElementsFactory
  // ) {
  //   // super('UserExt', serviceElementsFactory);
  // }

  constructor(
    http: HttpClient,
    httpUrlGenerator: HttpUrlGenerator,
    logger: Logger
  ) {
    super('Hero', http, httpUrlGenerator);
    logger.log('Created custom Hero EntityDataService');
  }

  override getAll(): Observable<UserExtResponse[]> {
    return this.http.get<UserExtResponse[]>(this.apiUrl);
  }

  override add(userExt: UserExtResponse): Observable<UserExtResponse> {
    return this.http.post<UserExtResponse>(this.apiUrl, userExt);
  }

  override update(id: any, userExt: any): Observable<UserExtResponse> {
    return this.http.put<UserExtResponse>(`${this.apiUrl}/${id}`, userExt);
  }

  override delete(id: number): Observable<any> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
