import { Injectable } from '@nestjs/common';
import { HttpClient } from '@angular/common/http';
import { CreateCallProviderDto } from '@ets/dto';

@Injectable()
export class CallProviderService {
  constructor(private readonly http: HttpClient) {}

  public getCallProviders() {
    return this.http.post<CreateCallProviderDto>(
      `http://localhost:3000/api/call-provider`, {}
    );
  }
}
