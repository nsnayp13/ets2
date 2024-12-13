import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { UserExtResponse } from '@ets/types';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class UserExtService {
  private apiUrl = `${environment.apiUrl}/user-ext`;

  constructor(
    private http: HttpClient,
  ) {}

  getAll(): Observable<UserExtResponse[]> {
    return this.http.get<UserExtResponse[]>(this.apiUrl);
  }

  add(userExt: UserExtResponse): Observable<UserExtResponse> {
    return this.http.post<UserExtResponse>(this.apiUrl, userExt);
  }

  update(id: number, userExt: UserExtResponse): Observable<UserExtResponse> {
    return this.http.put<UserExtResponse>(`${this.apiUrl}/${id}`, userExt);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
