import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { UserExtResponse } from '@ets/types';

@Injectable({
  providedIn: 'root',
})

export class UserExtService {
  private apiUrl = 'http://localhost:3000/api/user-ext';

  constructor(
    private http: HttpClient,
    // serviceElementsFactory: EntityCollectionServiceElementsFactory
  ) {
    // super('UserExt', serviceElementsFactory);
  }

  getAll(): Observable<UserExtResponse[]> {
    return this.http.get<UserExtResponse[]>(this.apiUrl);
  }

  add(userExt: UserExtResponse): Observable<UserExtResponse> {
    return this.http.post<UserExtResponse>(this.apiUrl, userExt);
  }

  // TODO: Поправить типы
  update(id: any, userExt: any): Observable<UserExtResponse> {
    return this.http.put<UserExtResponse>(`${this.apiUrl}/${id}`, userExt);
  }

  // TODO: Поправить типы
  delete(id: number): Observable<any> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
