import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
 
import { API_URL } from '../api.config';
 
@Injectable({ providedIn: 'root' })
export class CadastroService {
  private http = inject(HttpClient);
 
  cadastrarPaciente(dados: object) {
    return this.http.post(`${API_URL}/cadastro/paciente/`, dados);
  }
 
  cadastrarProfissional(dados: object) {
    return this.http.post(`${API_URL}/cadastro/profissional/`, dados);
  }
}
 