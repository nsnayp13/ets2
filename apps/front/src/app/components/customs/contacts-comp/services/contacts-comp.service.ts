import { Injectable } from '@angular/core';
import { Apollo } from 'apollo-angular';
import {
	GET_CONTACTSCOMP,
	CREATE_CONTACTSCOMP,
	UPDATE_CONTACTSCOMP,
	DELETE_CONTACTSCOMP,
} from '../contacts-comp.graphql';
import { Partner } from '../../../../../../../../apps/common/back-gql/graphql';
import { map } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class ContactsCompService {
	constructor(private apollo: Apollo) {}

	getAll() {
		return this.apollo.watchQuery({ query: GET_CONTACTSCOMP }).valueChanges;
	}

	getContactsComp() {
		return this.apollo
			.watchQuery<{ ContactsComp: Partner[] }>({
				query: GET_CONTACTSCOMP,
			})
			.valueChanges.pipe(map(result => result.data.ContactsComp));
	}

	create(input: any) {
		return this.apollo.mutate({ mutation: CREATE_CONTACTSCOMP, variables: { input } });
	}

	update(id: string, input: any) {
		return this.apollo.mutate({ mutation: UPDATE_CONTACTSCOMP, variables: { id, input } });
	}

	delete(id: string) {
		return this.apollo.mutate({ mutation: DELETE_CONTACTSCOMP, variables: { id } });
	}
}
