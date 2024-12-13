import { Injectable } from '@nestjs/common';
import { HttpClient } from '@angular/common/http';
import { CreateCallProviderDto } from '@ets/dto';
import { environment } from '../../../../environments/environment';

@Injectable()
export class ProviderService {
  constructor(private readonly http: HttpClient) {}

  public getProviders() {
    return this.http.get<CreateCallProviderDto>(
      `${environment.apiUrl}/call-provider`
    );
  }
}
