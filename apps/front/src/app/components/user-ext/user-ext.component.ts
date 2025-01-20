import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component, ComponentFactoryResolver, CUSTOM_ELEMENTS_SCHEMA, OnInit
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  UserExtResponse, ChangeData, UserResponse, CallProviderResponse
} from '@ets/types';
import { Observable } from 'rxjs';
import {
  DxButtonModule,
  DxCheckBoxModule,
  DxDataGridModule,
  DxLoadPanelModule,
  DxSelectBoxModule
} from 'devextreme-angular';
import { UserExtDataService } from './user-ext-data.service';
import { UsersServiceFacade } from '../../core/facades/users-service.facade';
import { CallProviderServiceFacade } from '../../core/facades/call-provider-service.facade';
import { LazyLoadingScriptService } from './lazy-loading-scripts.service';

@Component({
    selector: 'app-user-ext',
    imports: [
        CommonModule,
        DxDataGridModule,
        DxButtonModule,
        DxSelectBoxModule,
        DxCheckBoxModule,
        DxLoadPanelModule,
    ],
    templateUrl: './user-ext.component.html',
    styleUrl: './user-ext.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { ngSkipHydration: 'true' },
    schemas: [CUSTOM_ELEMENTS_SCHEMA]
})
export class UserExtComponent implements OnInit, AfterViewInit {
  value: any = null;


  private userExtUpdate: UserExtResponse | undefined;
  private userExtOld: UserExtResponse | undefined;

  private userExtLastId: number | undefined;
  private userExtAdd: UserExtResponse | undefined;

  private loading$: Observable<boolean> | undefined;

  public userExtDataEntities$!: Observable<UserExtResponse[]>;
  public userDataEntities$!: Observable<UserResponse[]>;
  public callProviderDataEntities$!: Observable<CallProviderResponse[]>;

  public editRowKey?: null = null;
  public isLoading = false;
  public loadPanelPosition = { of: '#gridContainer' };

  constructor(
    private userExtDataService: UserExtDataService,
    private usersServiceFacade: UsersServiceFacade,
    private callProviderServiceFacade: CallProviderServiceFacade,

    private componentFactoryResolver: ComponentFactoryResolver,
    private lazyLoadScriptService: LazyLoadingScriptService
  ) {}

  ngOnInit() {
    this.userExtDataEntities$ = this.userExtDataService.entities$;
    this.userDataEntities$ = this.usersServiceFacade.userDataEntities$;
    this.callProviderDataEntities$ = this.callProviderServiceFacade.callProviderDataEntities$;

    this.loading$ = this.userExtDataService.loading$;

    this.getUsersExtData();

    this.getUsers();
    this.callProviders();
  }

  ngAfterViewInit() {
    this.lazyLoadScriptService.loadScript('./assets/web-components/dev-extreme/browser/main.js').subscribe();
    this.lazyLoadScriptService.loadCSS('./assets/web-components/dev-extreme/browser/styles.css').subscribe();

    this.lazyLoadScriptService.loadScript('./assets/web-components/ets-dex-popup/browser/main.js').subscribe();
    this.lazyLoadScriptService.loadCSS('./assets/web-components/ets-dex-popup/browser/styles.css').subscribe();
  }

  // DxDataGridTypes.SavingEvent
  // ISavingEventExt
  public onSaving(e: any) {
    const change: ChangeData = e?.detail!.changes[0];
    if (change) {
      e.cancel = true;
      e.promise = this.processSaving(change);
    }
  }

  private addUser(newUserExt: UserExtResponse) {
    this.userExtDataEntities$.subscribe((userExtData) => {
      this.userExtLastId =
        Math.max(...userExtData.map((ue: UserExtResponse) => ue.id!)) + 1;
    });

    this.userExtAdd = Object.assign({}, newUserExt, { id: this.userExtLastId });
    this.userExtDataService.add(this.userExtAdd);
  }

  private updateUser(id: number, userExt: UserExtResponse) {
    this.userExtDataEntities$.subscribe((userExtData) => {
      this.userExtOld = userExtData.find((ue: UserExtResponse) => ue.id === id);
    });

    this.userExtUpdate = Object.assign({}, this.userExtOld, userExt);
    this.userExtDataService.update(this.userExtUpdate);
  }

  private deleteUser(id: number) {
    this.userExtDataService.delete(id);
  }

  private getUsersExtData() {
    this.userExtDataService.getAll();
  }

  public getUsers() {
    this.usersServiceFacade.getUsersData()
  }

  public callProviders() {
    this.callProviderServiceFacade.getCallProviderData()
  }

  private async processSaving(change: ChangeData) {
    this.isLoading = true;

    try {
      if (change.type == 'insert') {
        if (change.data) {
          this.addUser(change.data);
        }
      }
      if (change.type == 'remove') {
        this.deleteUser(change.key);
      }
      if (change.type == 'update') {
        if (change.data) {
          this.updateUser(change.key, change.data);
        }
      }

      this.editRowKey = null;
    } finally {
      this.isLoading = false;
    }
  }
}
