import type { Routes } from '@angular/router';

import { logadoGuard, visitanteGuard } from './core/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'home', pathMatch: 'full' },
  {
    path: 'login',
    canActivate: [visitanteGuard],
    loadComponent: () => import('./login/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'cadastro',
    canActivate: [visitanteGuard],
    loadComponent: () => import('./cadastro/cadastro.page').then((m) => m.CadastroPage),
  },
  {
    path: 'home',
    canActivate: [logadoGuard],
    loadComponent: () => import('./home/home.page').then((m) => m.HomePage),
  },
  {
    path: 'agendar-consulta',
    canActivate: [logadoGuard],
    loadComponent: () =>
      import('./agendar-consulta/agendar-consulta.page').then((m) => m.AgendarConsultaPage),
  },
  { path: '**', redirectTo: 'home' },
];
