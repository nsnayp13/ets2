import { Component, OnInit, WritableSignal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UserResponse, UserExtResponse, CallProviderResponse } from '@ets/types';
import { Observable } from 'rxjs';
import { Store } from '@ngrx/store';
import { DxButtonModule, DxCheckBoxModule, DxDataGridModule, DxSelectBoxModule } from 'devextreme-angular';
import { loadUserExts } from './store/user-ext.actions';
import { loadUsers } from '../user/store/user.actions';
import { loadCallProviders } from '../call-provider/store/call-provider.action';
import { DxDataGridTypes } from 'devextreme-angular/ui/data-grid';
import DevExpress from 'devextreme';
import Guid = DevExpress.data.Guid;

type FirstArgument<T> = T extends (...args: any) => any ? Parameters<T>[0]: never;

@Component({
  selector: 'app-user-ext',
  standalone: true,
  imports: [
    CommonModule,
    DxDataGridModule,
    DxButtonModule,
    DxSelectBoxModule,
    DxCheckBoxModule,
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

  users: any[] = [];
  // searchText: string | WritableSignal<string> | undefined = undefined;

  constructor(
    private store: Store<{ userExts: UserExtResponse[] }>,
    private storeUser: Store<{ users: UserResponse[] }>,
    private storeCallProvider: Store<{ callProviders: CallProviderResponse[] }>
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

  addUser(user: UserExtResponse) {
    console.log('addUser', user);
  }

  editUser(user: UserExtResponse) {
    console.log('editUser', user);
  }

  deleteUser(id: number) {
    console.log('deleteUser', id);
    //this.store.dispatch(UserExtActions.deleteUserExt({ id }));
  }

  customDisplayExpr(data: any): any {
    if (data) {
      return data.lastName + ' ' + data.name;
    }
    return '';
  }

  addRow() {
    console.log('addRow');
  }

  logEvent(message: string) {
    console.log("type event", message);
  }

  newRowPosition: DxDataGridTypes.NewRowPosition = 'viewportTop';

  scrollingMode: DxDataGridTypes.DataGridScrollMode = 'standard';

  changes = [];

  editRowKey = null;

  newRowPositionOptions: DxDataGridTypes.NewRowPosition[] = ['first', 'last', 'pageTop', 'pageBottom', 'viewportTop', 'viewportBottom'];

  scrollingModeOptions: DxDataGridTypes.DataGridScrollMode[] = ['standard', 'virtual'];


  onAddButtonClick = ({ row }: DxDataGridTypes.ColumnButtonClickEvent) => {
    console.log('onAddButtonClick', row);

    // const key = new Guid().toString();
    // this.changes = [{
    //   key,
    //   type: 'insert',
    //   insertAfterKey: row.key,
    // }];
    // this.editRowKey = key;
  };

  isAddButtonVisible({ row }: FirstArgument<DxDataGridTypes.ColumnButton['visible']>) {
    console.log('isAddButtonVisible', row);
    // return !row.isEditing;
  }

  async onRowInserted(e: DxDataGridTypes.RowInsertedEvent) {
    console.log('onRowInserted', e);

    // await e.component.navigateToRow(e.key);
  }



}
