import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UserResponse, UserExtResponse, CallProviderResponse } from '@ets/types';
import { Observable } from 'rxjs';
import { Store } from '@ngrx/store';
import {
  DxButtonModule,
  DxCheckBoxModule,
  DxDataGridModule,
  DxLoadPanelModule,
  DxSelectBoxModule
} from 'devextreme-angular';
import { loadUserExts } from './store/user-ext.actions';
import { loadUsers } from '../user/store/user.actions';
import { loadCallProviders } from '../call-provider/store/call-provider.action';
import { DxDataGridTypes } from 'devextreme-angular/ui/data-grid';


@Component({
  selector: 'app-user-ext',
  standalone: true,
  imports: [
    CommonModule,
    DxDataGridModule,
    DxButtonModule,
    DxSelectBoxModule,
    DxCheckBoxModule,
    DxLoadPanelModule,
  ],
  templateUrl: './user-ext.component.html',
  styleUrl: './user-ext.component.css',
})
export class UserExtComponent implements OnInit {
  // userExts$: Observable<UserExt[]>;
  // users$: Observable<User[]>;
  // callProviders$: Observable<CallProvider[]>;

  userExts$: Observable<any>;
  users$: Observable<any>;
  callProviders$: Observable<any>;

  changes: any = [];
  editRowKey?: null = null;
  isLoading = false;
  loadPanelPosition = { of: '#gridContainer' };

  constructor(
    private store: Store<{ userExts: UserExtResponse[] }>,
    private storeUser: Store<{ users: UserResponse[] }>,
    private storeCallProvider: Store<{ callProviders: CallProviderResponse[] }>,
  ) {
    this.userExts$ = store.select((state) => state.userExts);
    this.users$ = storeUser.select((state) => state.users);
    this.callProviders$ = storeCallProvider.select(
      (state) => state.callProviders
    );
  }

  ngOnInit() {
    this.store.dispatch(loadUserExts());
    this.storeUser.dispatch(loadUsers());
    this.storeCallProvider.dispatch(loadCallProviders());

    this.userExts$.pipe().subscribe(console.log);
    this.users$.pipe().subscribe(console.log);
    this.callProviders$.pipe().subscribe(console.log);
  }

  customDisplayExpr(data: any): any {
    if (data) {
      return data.lastName + ' ' + data.name;
    }

    return '';
  }

  onSaving(e: DxDataGridTypes.SavingEvent) {
    const change = e.changes[0];

    console.log('Данные сохранены')

    if (change) {
      e.cancel = true;
      e.promise = this.processSaving(change);
    }
  }

  async processSaving(change: any) {
    this.isLoading = true;

    try {
      if(change.type == "insert") {
        console.log('insert');
      }
      if(change.type == "remove") {
        console.log('remove');
      }
      if(change.type == "update") {
        console.log('update');
      }

      this.editRowKey = null;
      // this.changes = [];
    } finally {
      this.isLoading = false;
    }
  }


}
