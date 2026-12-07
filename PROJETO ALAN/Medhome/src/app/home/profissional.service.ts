import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from '../api.config';

export interface ProfissionalApi {
  id: number;
  nome: string;
  foto: string | null;
  profissao: string;
  descricao: string;
  disponivel: boolean;
  servicos: { id: number; nome: string; preco: string }[];
}

@Injectable({ providedIn: 'root' })
export class HomeService {
  private http = inject(HttpClient);

  listarProfissionais() {
    return this.http.get<ProfissionalApi[]>(`${API_URL}/profissionais/`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('access')}` },
    });
  }
}