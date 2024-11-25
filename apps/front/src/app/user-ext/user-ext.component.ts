import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { User, UserExt, CallProvider } from '@ets/types';
import { Observable } from 'rxjs';
import { Store } from '@ngrx/store';
import { DxDataGridModule } from 'devextreme-angular';
import { loadUserExts } from './store/user-ext.actions';
import { loadUsers } from '../components/user/store/user.actions';
import { loadCallProviders } from '../components/call-provider/store/call-provider.action';

@Component({
  selector: 'app-user-ext',
  standalone: true,
  imports: [CommonModule, DxDataGridModule],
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
  dataSource: any[] = [];

  constructor(
    private store: Store<{ userExts: UserExt[] }>,
    private storeUser: Store<{ users: User[] }>,
    private storeCallProvider: Store<{ callProvider: CallProvider[] }>
    // private storeCallProvider: Store<{ callProvider: CallProvider[] }>
  )
  {
    this.userExts$ = store.select((state) => state.userExts);
    this.users$ = storeUser.select((state) => state.users);
    this.callProviders$ = storeCallProvider.select((state) => state.callProvider);
  }

  ngOnInit() {
    this.store.dispatch(loadUserExts());
    this.storeUser.dispatch(loadUsers());
    this.storeCallProvider.dispatch(loadCallProviders());

    this.userExts$.pipe().subscribe((value) => {
       console.log('loadUserExts value', value);
    });

    this.users$.pipe().subscribe((value) => {
      console.log('loadUsers value', value);
    });

    this.callProviders$.pipe().subscribe((value) => {
      console.log('loadCallProviders value', value);
    });

    // this.providerService.getProviders().subscribe(providers => {
    //   console.log('providers', providers);
    // })
  }

  addUser() {}

  editUser(user: UserExt) {}

  deleteUser(id: number) {
    //this.store.dispatch(UserExtActions.deleteUserExt({ id }));
  }
}
