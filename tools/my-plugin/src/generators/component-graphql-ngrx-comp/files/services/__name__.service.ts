import { Injectable } from '@angular/core';
import { Apollo } from 'apollo-angular';
import {
  GET_<%= className.toUpperCase() %>,
  CREATE_<%= className.toUpperCase() %>,
  UPDATE_<%= className.toUpperCase() %>,
  DELETE_<%= className.toUpperCase() %>,
} from '../<%= fileName %>.graphql';
import { Partner } from '../../../../../../../../apps/common/back-gql/graphql';
import { map } from 'rxjs';


@Injectable({ providedIn: 'root' })
export class <%= className %>Service {
  constructor(private apollo: Apollo) {}

  getAll() {
    return this.apollo.watchQuery({ query: GET_<%= className.toUpperCase() %> }).valueChanges;
  }

  get<%= className %>() {
    return this.apollo
      .watchQuery<{ <%= className %>: Partner[] }>({
        query: GET_<%= className.toUpperCase() %>,
      })
      .valueChanges.pipe(map((result) => result.data.<%= className %>));
  }

  create(input: any) {
    return this.apollo.mutate({ mutation: CREATE_<%= className.toUpperCase() %>, variables: { input } });
  }

  update(id: string, input: any) {
    return this.apollo.mutate({ mutation: UPDATE_<%= className.toUpperCase() %>, variables: { id, input } });
  }

  delete(id: string) {
    return this.apollo.mutate({ mutation: DELETE_<%= className.toUpperCase() %>, variables: { id } });
  }
}

