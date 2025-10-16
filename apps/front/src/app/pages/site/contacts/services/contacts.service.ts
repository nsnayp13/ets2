import { Injectable } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { GET_CONTACTS } from '../contacts.graphql';
import { DepartmentOutput } from '@common/back-gql/graphql';
import { map } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class ContactsService {
	constructor(private apollo: Apollo) {}

	getAll() {
		return this.apollo.watchQuery({ query: GET_CONTACTS }).valueChanges;
	}

	getContacts() {
		return this.apollo
			.watchQuery<{ departments: DepartmentOutput[] }>({
				query: GET_CONTACTS,
			})
			.valueChanges.pipe(
				map(result => {
					return result.data.departments;
				}),
			);
	}
}
