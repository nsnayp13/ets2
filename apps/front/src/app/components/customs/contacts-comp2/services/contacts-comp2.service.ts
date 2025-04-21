import { Injectable } from '@angular/core';
import { Apollo } from 'apollo-angular';
import {
	GET_CONTACTSCOMP2,
	CREATE_CONTACTSCOMP2,
	UPDATE_CONTACTSCOMP2,
	DELETE_CONTACTSCOMP2,
} from '../contacts-comp2.graphql';
import { Partner } from '../../../../../../../../apps/common/back-gql/graphql';
import { map } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class ContactsComp2Service {
	constructor(private apollo: Apollo) {}

	getAll() {
		return this.apollo.watchQuery({ query: GET_CONTACTSCOMP2 }).valueChanges;
	}

	getContactsComp2() {
		return this.apollo
			.watchQuery<{ partners: Partner[] }>({
				query: GET_CONTACTSCOMP2,
			})
			.valueChanges.pipe(
				map(result => {
					console.log('GraphQL result service', result.data.partners);
					return result.data.partners;
				}),
			);
	}

	create(input: any) {
		return this.apollo.mutate({ mutation: CREATE_CONTACTSCOMP2, variables: { input } });
	}

	update(id: string, input: any) {
		return this.apollo.mutate({ mutation: UPDATE_CONTACTSCOMP2, variables: { id, input } });
	}

	delete(id: string) {
		return this.apollo.mutate({ mutation: DELETE_CONTACTSCOMP2, variables: { id } });
	}
}
