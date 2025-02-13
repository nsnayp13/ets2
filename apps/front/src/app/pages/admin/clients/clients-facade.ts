import {lastValueFrom, Observable} from 'rxjs';
import {Injectable} from '@angular/core';
import {EntityCollectionService, EntityServices} from '@ngrx/data';
import {
  ClientResponsibleReportResponseDto
} from '../../../../../../common/back/models/app/models/client-responsible-report-response-dto';

@Injectable({
  providedIn: 'root',
})
export class ClientsFacade {
  public clientDataEntities$!: Observable<ClientResponsibleReportResponseDto[]>;
  private clientDataService: EntityCollectionService<ClientResponsibleReportResponseDto>;

  private clientUpdate: any;
  private clientOld: any | undefined;

  constructor(private entityServices: EntityServices) {
    this.clientDataService = entityServices.getEntityCollectionService('Client');
    this.clientDataEntities$ = this.clientDataService.entities$;
  }

  public getClientsData() {
    return this.clientDataService.getAll();
  }

  public getClientsDataEntities() {
    return this.clientDataEntities$;
  }

  // updateClient(key: number, data: Partial<ClientResponsibleReportResponseDto>) {
  // 	this.clientDataEntities$.subscribe(clientData => {
  // 		this.clientOld = clientData.find((ue: any) => ue.userId === key);
  // 	});
  //
  // 	this.clientUpdate = Object.assign({}, this.clientOld, data);
  // 	this.clientDataService.update(this.clientUpdate);
  // }

  async updateClient(key: number, data: Partial<ClientResponsibleReportResponseDto>) {

    const clientData = await lastValueFrom(this.clientDataService.getAll())


    this.clientOld = clientData.find(
      (ue: ClientResponsibleReportResponseDto) => ue.id === key,
    );

    if (this.clientOld) {
      this.clientUpdate = {...this.clientOld, ...data};
      this.clientDataService.update(this.clientUpdate);
    }

  }

  getOrdersByDate(date: any): Observable<any> {
    return this.clientDataService.getWithQuery({period: date});
  }
}
