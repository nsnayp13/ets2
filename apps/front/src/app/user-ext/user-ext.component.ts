import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { User, UserExt } from '@ets/types';
import { Observable } from 'rxjs';
import { Store } from '@ngrx/store';
import { DxDataGridModule } from 'devextreme-angular';
import { loadUserExts } from './store/user-ext.actions';
import { selectUser } from './store/user-ext.selectors';


@Component({
  selector: 'app-user-ext',
  standalone: true,
  imports: [CommonModule, DxDataGridModule],
  templateUrl: './user-ext.component.html',
  styleUrl: './user-ext.component.css',
})
export class UserExtComponent implements OnInit {
  // userExts$: Observable<UserExt[]>;
  userExts$: Observable<any>;
  users$: Observable<any>;

  users: any[] = [];
  dataSource: any[] = [];

  constructor(
    private store: Store<{ userExts: UserExt[] }>,
    private storeUser: Store<{ users: User[] }>,

    // private userExtFrontService: UserExtFrontService
  ) {
    // this.userExts$ = store.select((state) => state.userExts);
    this.userExts$ = store.select((state) => state.userExts);
    this.users$ = storeUser.select(selectUser);
    // this.userExts$ = store.select(selectUserExt);
  }

  ngOnInit() {
    // this.store.dispatch(UserExtActions.loadUserExts());
    this.store.dispatch(loadUserExts());

    // this.userExts$
    //   .pipe()
    //   .subscribe(value => {
    //   console.log('loadUserExts value', value);
    // })

    this.users$
      .pipe()
      .subscribe(value => {
      console.log('loadUsers value', value);
    })

    // this.userExtFrontService.getUsers().subscribe((data) => {
    //   this.users = data;
    //   this.dataSource = this.createDataSource(data); // Создание источника данных для вашего grid
    // });
  }

  // createDataSource(users: any[]): any[] {
  //   // Пример создания источника данных
  //   return users.map(user => ({
  //     id: user.id,
  //     userId: user.id, // Поле для отображения в grid
  //     // другие поля...
  //   }));
  // }

  addUser() {}

  editUser(user: UserExt) {}

  deleteUser(id: number) {
    //this.store.dispatch(UserExtActions.deleteUserExt({ id }));
  }
}
