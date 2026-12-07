import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';

import { API_URL } from '../api.config';

export interface Servico {
  id: number;
  nome: string;
  descricao: string;
  preco: string;
}

export interface Profissional {
  id: number;
  nome: string;
  telefone: string;
  registro_profissional: string;
  disponivel: boolean;
  servicos: Servico[];
}

export interface Endereco {
  id: number;
  apelido: string;
  rua: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  endereco_completo: string;
}

export type StatusAgendamento = 'pendente' | 'aceito' | 'recusado' | 'cancelado' | 'concluido';

export interface Agendamento {
  id: number;
  status: StatusAgendamento;
  data_hora: string;
  observacao: string;
  valor_total: string;
  paciente_nome: string;
  paciente_telefone: string;
  profissional_nome: string;
  endereco_completo: string;
  itens: { id: number; servico: number; servico_nome: string; preco_cobrado: string }[];
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);

  // Cadastro
  cadastrarPaciente(dados: object) {
    return this.http.post(`${API_URL}/cadastro/paciente/`, dados);
  }

  cadastrarProfissional(dados: object) {
    return this.http.post(`${API_URL}/cadastro/profissional/`, dados);
  }

  // Profissionais
  listarProfissionais() {
    return this.http.get<Profissional[]>(`${API_URL}/profissionais/`);
  }

  buscarProfissional(id: number) {
    return this.http.get<Profissional>(`${API_URL}/profissionais/${id}/`);
  }

  horariosLivres(id: number, data: string) {
    return this.http.get<string[]>(`${API_URL}/profissionais/${id}/horarios/`, { params: { data } });
  }

  // Endereços do usuário logado
  listarEnderecos() {
    return this.http.get<Endereco[]>(`${API_URL}/enderecos/`);
  }

  criarEndereco(dados: Partial<Endereco>) {
    return this.http.post<Endereco>(`${API_URL}/enderecos/`, dados);
  }

  // Agendamentos
  listarAgendamentos() {
    return this.http.get<Agendamento[]>(`${API_URL}/agendamentos/`);
  }

  criarAgendamento(dados: object) {
    return this.http.post<Agendamento>(`${API_URL}/agendamentos/`, dados);
  }

  responderAgendamento(id: number, acao: 'aceitar' | 'recusar' | 'cancelar') {
    return this.http.patch<Agendamento>(`${API_URL}/agendamentos/${id}/${acao}/`, {});
  }
}

const CAMPOS: Record<string, string> = {
  nome: 'Nome',
  cpf: 'CPF',
  email: 'E-mail',
  senha: 'Senha',
  telefone: 'Telefone',
  data_nascimento: 'Data de nascimento',
  sexo: 'Sexo',
  registro_profissional: 'Registro profissional',
  servicos: 'Serviços',
  endereco: 'Endereço',
  data_hora: 'Data e horário',
};

/** Transforma o erro da API em uma frase para mostrar ao usuário. */
export function mensagemDeErro(erro: unknown): string {
  if (!(erro instanceof HttpErrorResponse)) return 'Algo deu errado. Tente novamente.';
  if (erro.status === 0) return 'Sem conexão com o servidor. Verifique sua internet.';
  if (erro.status >= 500) return 'O servidor teve um problema. Tente novamente em instantes.';

  const corpo = erro.error;
  if (corpo?.detail) {
    if (String(corpo.detail).includes('No active account')) return 'E-mail ou senha incorretos.';
    return String(corpo.detail);
  }
  if (corpo && typeof corpo === 'object') {
    const [campo, valor] = Object.entries(corpo)[0] ?? [];
    if (campo) {
      const texto = achatar(valor);
      const nome = CAMPOS[campo];
      return nome && campo !== 'non_field_errors' ? `${nome}: ${texto}` : texto;
    }
  }
  return 'Não foi possível concluir. Confira os dados.';
}

function achatar(valor: unknown): string {
  if (Array.isArray(valor)) return valor.map(achatar).filter(Boolean)[0] ?? '';
  if (valor && typeof valor === 'object') return achatar(Object.values(valor)[0]);
  return String(valor ?? '');
}
