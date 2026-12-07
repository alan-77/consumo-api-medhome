import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';

import { AuthService } from './auth.service';

/** Envia o token em todas as requisições e desloga se ele expirar. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const publica = req.url.includes('/auth/login/') || req.url.includes('/cadastro/');
  const token = auth.token;

  const requisicao =
    token && !publica ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(requisicao).pipe(
    catchError((erro: HttpErrorResponse) => {
      if (erro.status === 401 && !publica) {
        auth.logout();
      }
      return throwError(() => erro);
    }),
  );
};
