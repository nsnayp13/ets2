import { Injectable } from '@nestjs/common';
import { HttpClient } from '@angular/common/http';
import { CreateCallProviderDto } from '@ets/dto';

@Injectable()
export class ProviderService {
  constructor(private readonly http: HttpClient) {}

  public getProviders() {
    return this.http.get<CreateCallProviderDto>(
      `http://localhost:3000/api/call-provider`
    );
  }
}
