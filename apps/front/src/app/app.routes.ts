import { Route } from '@angular/router';
import { authRoutes } from '@auth/auth.routes';
import { LayoutComponent } from '@app/shared/layouts/layout/layout.component';
import { AuthGuard } from '@app/core/guards/auth.guard';
import { EmptyLayoutComponent } from '@app/shared/layouts/empty-layout/empty-layout.component';
// import { LayoutComponent } from './shared/layouts/layout/layout.component';
// import { EmptyLayoutComponent } from './shared/layouts/empty-layout/empty-layout.component';
// import { AuthGuard } from './core/guards/auth.guard';

export const appRoutes: Route[] = [
  { path: '', pathMatch: 'full', redirectTo: '' },
  {
    path: '',
    component: LayoutComponent,
    canActivate: [AuthGuard],
    children: [
      {
        path: '',
        loadComponent: () => import('./components/start/start.component').then(m => m.StartComponent),
      },
      {
        path: '',
        component: EmptyLayoutComponent,
        children: [
          {
            path: 'profile',
            canActivate: [AuthGuard],
            loadComponent: () =>
              import('./pages/profile/profile.component').then(m => m.ProfileComponent),
          },
        ],
      },
    ],
  },
  {
    path: '',
    component: LayoutComponent,
    canActivate: [AuthGuard],
    children: [
      {
        path: 'not-permission',
        loadComponent: () =>
          import('./pages/not-permission-page/not-permission-page.component').then(
            m => m.NotPermissionPageComponent,
          ),
      },
    ],
  },
  {
    path: 'auth',
    loadChildren: () =>
      import('./pages/auth/auth.routes').then(
        (m) => m.authRoutes
      ),
  },
  { path: '**', redirectTo: '' },
];
