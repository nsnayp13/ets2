import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { User, UserExt } from '@ets/types';
import { Observable } from 'rxjs';
import { Store } from '@ngrx/store';
import { DxDataGridModule } from 'devextreme-angular';
import { loadUserExts } from './store/user-ext.actions';
import { loadUsers } from '../components/user/store/user.actions';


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
  userExts$: Observable<any>;
  users$: Observable<any>;

  users: any[] = [];
  dataSource: any[] = [];

  constructor(
    private store: Store<{ userExts: UserExt[] }>,
    private storeUser: Store<{ users: User[] }>,
    // private callProviderService: CallProviderService,
  ) {
    this.userExts$ = store.select((state) => state.userExts);
    this.users$ = storeUser.select((state) => state.users);
  }

  ngOnInit() {
    this.store.dispatch(loadUserExts());
    this.storeUser.dispatch(loadUsers());

    this.userExts$
      .pipe()
      .subscribe(value => {
        // console.log('loadUserExts value', value);
    })

    this.users$
      .pipe()
      .subscribe(value => {
        console.log('loadUsers value', value);
    })

    // this.callProviderService.getCallProviders().subscribe(providers => {
    //   console.log('providers', providers);
    // })
  }

  addUser() {}

  editUser(user: UserExt) {}

  deleteUser(id: number) {
    //this.store.dispatch(UserExtActions.deleteUserExt({ id }));
  }
}
