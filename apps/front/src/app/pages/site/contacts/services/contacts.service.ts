import { Injectable } from '@angular/core';
import { map, of } from 'rxjs';
import { delay } from 'rxjs/operators';
import { IContactsEntity } from '../contacts.model';
import { Apollo } from 'apollo-angular';
import { GET_PARTNERS } from '@app/pages/site/contacts/partners.graphql';
import { Partner } from '../../../../../../../common/back-gql/graphql';

@Injectable({ providedIn: 'root' })
export class ContactsService {

  constructor(private apollo: Apollo) {}

	getData() {
		const data: IContactsEntity[] = [
			{ id: '1', title: 'One' },
			{ id: '2', title: 'Two' },
		];
		return of(data).pipe(delay(500)); // эмуляция запроса
	}

  getPartners() {
    return this.apollo
      .watchQuery<{ partners: Partner[] }>({
        query: GET_PARTNERS,
      })
      .valueChanges.pipe(map((result) => result.data.partners));
  }

}
