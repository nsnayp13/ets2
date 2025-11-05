import { inject, Injectable } from '@angular/core';
import { Apollo, QueryRef } from 'apollo-angular';
import { <%= graphqlConst %> } from '../<%= fileName %>.graphql';
import { <%= className %>Store } from './<%= fileName %>.signal-store';

@Injectable({ providedIn: 'root' })
export class <%= className %>Service {
  private apollo = inject(Apollo);
  private store = inject(<%= className %>Store);
  private queryRef: QueryRef<{ <%= dataField %>: <%= entityType %>[] }, Record<string, never>> | undefined;

  initQuery() {
    if (this.queryRef) return;

    this.store.setLoading(true);
    this.queryRef = this.apollo.watchQuery<{ <%= dataField %>: <%= entityType %>[] }, Record<string, never>>({
      query: <%= graphqlConst %>,
      fetchPolicy: 'cache-and-network',
      errorPolicy: 'all',
    });

    this.queryRef.valueChanges.subscribe(result => {
      this.store.setData(result.data?.<%= dataField %> ?? []);
    });
  }

  refetch() {
    void this.queryRef?.refetch();
  }
}


