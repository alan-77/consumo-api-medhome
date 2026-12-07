import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthService } from './auth.service';

/** Só deixa entrar quem está logado. */
export const logadoGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.logado ? true : inject(Router).parseUrl('/login');
};

/** Quem já está logado não precisa ver login/cadastro. */
export const visitanteGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.logado ? inject(Router).parseUrl('/home') : true;
};
