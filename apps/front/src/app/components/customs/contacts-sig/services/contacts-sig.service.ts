import { Injectable } from '@angular/core';
import { Apollo } from 'apollo-angular';
import {
	GET_CONTACTSSIG,
	CREATE_CONTACTSSIG,
	UPDATE_CONTACTSSIG,
	DELETE_CONTACTSSIG,
} from '../contacts-sig.graphql';
import { Partner } from '../../../../../../../../apps/common/back-gql/graphql';
import { map } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class ContactsSigService {
	constructor(private apollo: Apollo) {}

	getAll() {
		return this.apollo.watchQuery({ query: GET_CONTACTSSIG }).valueChanges;
	}

	getContactsSig() {
		return this.apollo
			.watchQuery<{ partners: Partner[] }>({
				query: GET_CONTACTSSIG,
			})
			.valueChanges.pipe(
				map(result => {
					console.log('GraphQL result service', result.data.partners);
					return result.data.partners;
				}),
			);
	}

	create(input: any) {
		return this.apollo.mutate({ mutation: CREATE_CONTACTSSIG, variables: { input } });
	}

	update(id: string, input: any) {
		return this.apollo.mutate({ mutation: UPDATE_CONTACTSSIG, variables: { id, input } });
	}

	delete(id: string) {
		return this.apollo.mutate({ mutation: DELETE_CONTACTSSIG, variables: { id } });
	}
}
