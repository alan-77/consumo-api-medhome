import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from '../api.config';

@Injectable({ providedIn: 'root' })
export class LoginService {
  private http = inject(HttpClient);

  login(email: string, senha: string) {
    return this.http.post<{ access: string; refresh: string; usuario: { tipo: string } }>(
      `${API_URL}/auth/login/`, 
      { email, password: senha },
    );
  }
}