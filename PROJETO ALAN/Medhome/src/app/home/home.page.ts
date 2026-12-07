import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonBadge,
  IonButton,
  IonChip,
  IonContent,
  IonHeader,
  IonIcon,
  IonLabel,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  calendarOutline,
  checkmarkOutline,
  closeOutline,
  locationOutline,
  personOutline,
} from 'ionicons/icons';

import { HomeService } from './profissional.service';

type TipoUsuario = 'cuidador' | 'paciente';
type StatusSolicitacao = 'pendente' | 'aceita' | 'recusada';

interface Profissional {
  id: number;
  nome: string;
  descricao: string;
  servicos: string[];
  foto?: string;
}

interface Solicitacao {
  id: number;
  paciente: string;
  foto?: string;
  servicos: string[];
  dataFormatada: string;
  endereco: string;
  observacao?: string;
  total: number;
  status: StatusSolicitacao;
}

@Component({
  selector: 'app-home',
  templateUrl: './home.page.html',
  styleUrls: ['./home.page.scss'],
  standalone: true,
  imports: [
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonChip,
    IonLabel,
    IonButton,
    IonIcon,
    IonBadge,
  ],
})
export class HomePage implements OnInit {
  private homeService = inject(HomeService);
  private cdr = inject(ChangeDetectorRef);
  tipoUsuario: TipoUsuario = 'paciente';
  busca = '';
  profissionais: Profissional[] = [];
  solicitacoes: Solicitacao[] = [
    {
      id: 1,
      paciente: 'João Pereira',
      servicos: ['Curativo', 'Aferição de sinais vitais'],
      dataFormatada: 'Segunda-feira, 07 de dezembro - 09:00hs',
      endereco: 'Rua das Flores, 120 - Centro, Floriano',
      observacao: 'Portão azul, interfone 12.',
      total: 95,
      status: 'pendente',
    },
    {
      id: 2,
      paciente: 'Maria Oliveira',
      servicos: ['Aplicação de injetável'],
      dataFormatada: 'Terça-feira, 08 de dezembro - 14:00hs',
      endereco: 'Av. Brasil, 45 - Irapuá, Floriano',
      total: 45,
      status: 'pendente',
    },
    {
      id: 3,
      paciente: 'Pedro Santos',
      servicos: ['Acompanhamento domiciliar'],
      dataFormatada: 'Quarta-feira, 09 de dezembro - 16:00hs',
      endereco: 'Rua Piauí, 300 - Centro, Floriano',
      total: 120,
      status: 'aceita',
    },
  ];

  constructor() {
    addIcons({
      calendarOutline,
      checkmarkOutline,
      closeOutline,
      locationOutline,
      personOutline,
    });
  }

  ngOnInit() {
    try {
      const usuario = JSON.parse(localStorage.getItem('usuario') ?? 'null');
      this.tipoUsuario = usuario?.tipo === 'profissional' ? 'cuidador' : 'paciente';
    } catch {
      this.tipoUsuario = 'paciente';
    }
      console.log('usuario salvo:', localStorage.getItem('usuario'));
      console.log('tipo:', this.tipoUsuario);

    this.homeService.listarProfissionais().subscribe({
  next: (lista) => {
    this.profissionais = lista.map((p) => ({
      id: p.id,
      nome: p.nome,
      descricao: p.descricao ?? '',
      servicos: (p.servicos ?? []).map((s) => s.nome),
      foto: p.foto ?? '',
    }));
    this.cdr.detectChanges(); // <- força a tela a atualizar
  },
  error: (e) => console.log('ERRO:', e.status, e.error),
});
  }

  get ehCuidador(): boolean {
    return this.tipoUsuario === 'cuidador';
  }

  get ehPaciente(): boolean {
    return this.tipoUsuario === 'paciente';
  }

  get profissionaisFiltrados(): Profissional[] {
    const termo = this.normalizar(this.busca.trim());
    if (!termo) return this.profissionais;

    return this.profissionais.filter((p) =>
      this.normalizar([p.nome, p.descricao, ...p.servicos].join(' ')).includes(termo),
    );
  }

  // Ignora maiúsculas e acentos na busca
  private normalizar(texto: string): string {
    return texto
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }

  aceitar(s: Solicitacao) {
    s.status = 'aceita';
  }

  recusar(s: Solicitacao) {
    s.status = 'recusada';
  }

  corStatus(status: StatusSolicitacao): string {
    return { pendente: 'warning', aceita: 'success', recusada: 'danger' }[status];
  }

  rotuloStatus(status: StatusSolicitacao): string {
    return { pendente: 'Pendente', aceita: 'Aceita', recusada: 'Recusada' }[status];
  }

  formatar(valor: number): string {
    return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }
}