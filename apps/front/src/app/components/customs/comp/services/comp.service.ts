import { Injectable } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { GET_COMP, CREATE_COMP, UPDATE_COMP, DELETE_COMP } from '../comp.graphql';
import { Partner } from '../../../../../../../../apps/common/back-gql/graphql';
import { map } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class CompService {
	constructor(private apollo: Apollo) {}

	getAll() {
		return this.apollo.watchQuery({ query: GET_COMP }).valueChanges;
	}

	getComp() {
		return this.apollo
			.watchQuery<{ part: Partner[] }>({
				query: GET_COMP,
			})
			.valueChanges.pipe(
				map(result => {
					console.log('GraphQL result service', result.data.partners);
					return result.data.part;
				}),
			);
	}

	create(input: any) {
		return this.apollo.mutate({ mutation: CREATE_COMP, variables: { input } });
	}

	update(id: string, input: any) {
		return this.apollo.mutate({ mutation: UPDATE_COMP, variables: { id, input } });
	}

	delete(id: string) {
		return this.apollo.mutate({ mutation: DELETE_COMP, variables: { id } });
	}
}
