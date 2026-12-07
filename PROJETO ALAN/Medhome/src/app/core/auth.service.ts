import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';

import { API_URL } from '../api.config';

export type TipoUsuario = 'paciente' | 'profissional';

export interface Usuario {
  id: number;
  nome: string;
  email: string;
  tipo: TipoUsuario;
  telefone?: string;
}

interface RespostaLogin {
  access: string;
  refresh: string;
  usuario: Usuario;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  readonly usuario = signal<Usuario | null>(this.lerUsuario());

  get token(): string | null {
    return localStorage.getItem('access');
  }

  get logado(): boolean {
    return !!this.token && !!this.usuario();
  }

  login(email: string, senha: string) {
    return this.http
      .post<RespostaLogin>(`${API_URL}/auth/login/`, { email: email.trim().toLowerCase(), password: senha })
      .pipe(
        tap((res) => {
          localStorage.setItem('access', res.access);
          localStorage.setItem('refresh', res.refresh);
          localStorage.setItem('usuario', JSON.stringify(res.usuario));
          this.usuario.set(res.usuario);
        }),
      );
  }

  logout() {
    localStorage.removeItem('access');
    localStorage.removeItem('refresh');
    localStorage.removeItem('usuario');
    this.usuario.set(null);
    this.router.navigateByUrl('/login', { replaceUrl: true });
  }

  private lerUsuario(): Usuario | null {
    try {
      return JSON.parse(localStorage.getItem('usuario') ?? 'null');
    } catch {
      return null;
    }
  }
}
