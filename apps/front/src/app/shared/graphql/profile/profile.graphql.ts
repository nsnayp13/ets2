import { Apollo } from 'apollo-angular';
import { Injectable } from '@angular/core';
import { GET_PROFILE } from './profile.query';
import { ProfileModel } from '../../../../../../common/back-gql/graphql';

@Injectable({ providedIn: 'root' })
export class ProfileGraphqlService {
	constructor(private apollo: Apollo) {}

	getProfile() {
		return this.apollo.watchQuery<{ profile: ProfileModel }>({ query: GET_PROFILE })
			.valueChanges;
	}
}
