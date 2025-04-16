import { BehaviorSubject, Observable } from 'rxjs';
import { Injectable } from '@angular/core';
import { EntityCollectionService, EntityServices } from '@ngrx/data';
import { Partner } from '../../../../../../../common/back-gql/graphql';
import { LoadContactsUseCase } from '@app/pages/site/contacts/services/contacts.use-case';
// import { ContactsResponse } from '@ets/types'; // Добавить тип

interface ContactsResponse {
	[key: string]: any;
}

@Injectable({
	providedIn: 'root',
})
export class ContactsFacade {
	public contactsDataEntities$!: Observable<Partial<ContactsResponse[]>>;
	private contactsDataService: EntityCollectionService<Partial<ContactsResponse>>;

  private readonly partners$ = new BehaviorSubject<Partner[]>([]);


  constructor(
    entityServices: EntityServices,
    private getAllPartners: LoadContactsUseCase
  ) {
		this.contactsDataService = entityServices.getEntityCollectionService('Contacts');
		this.contactsDataEntities$ = this.contactsDataService.entities$;
	}

	public getContactsData() {
		this.contactsDataService.getAll();

		console.log('this.contactsDataService', this.contactsDataService);
		console.log('this.contactsDataEntities$', this.contactsDataEntities$);
	}

	// Добавить тип
	// public add(entity: any) {
	//   this.contactsDataService.add(entity);
	// }

  loadPartners() {
    this.getAllPartners.execute().subscribe((partners) => {
      this.partners$.next(partners);
    });
  }

  getPartners$() {
    return this.partners$.asObservable();
  }
}
