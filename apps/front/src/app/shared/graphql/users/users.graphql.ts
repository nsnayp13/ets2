import { Apollo } from 'apollo-angular';
import { Injectable } from '@angular/core';
import { GET_USERS } from './users.query';
import { UserOutput } from '@common/back-gql/graphql';

@Injectable({ providedIn: 'root' })
export class UsersGraphqlService {
	constructor(private apollo: Apollo) {}

	getUsers() {
		return this.apollo.watchQuery<{ users: UserOutput[] }>({ query: GET_USERS }).valueChanges;
	}
}
