import { Injectable } from '@angular/core';
import { Apollo } from 'apollo-angular';
import {
	CREATE_CONTACTS,
	DELETE_CONTACTS,
	GET_CONTACTS,
	UPDATE_CONTACTS,
} from '../contacts.graphql';
import { Partner } from '../../../../../../../../apps/common/back-gql/graphql';
import { map } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class ContactsService {
	constructor(private apollo: Apollo) {}

	getAll() {
		return this.apollo.watchQuery({ query: GET_CONTACTS }).valueChanges;
	}

	getContacts() {
		return this.apollo
			.watchQuery<{ partners: Partner[] }>({
				query: GET_CONTACTS,
			})
			.valueChanges.pipe(
				map(result => {
					return result.data.partners;
				}),
			);
	}

	create(input: any) {
		return this.apollo.mutate({ mutation: CREATE_CONTACTS, variables: { input } });
	}

	update(id: string, input: any) {
		return this.apollo.mutate({ mutation: UPDATE_CONTACTS, variables: { id, input } });
	}

	delete(id: string) {
		return this.apollo.mutate({ mutation: DELETE_CONTACTS, variables: { id } });
	}
}
