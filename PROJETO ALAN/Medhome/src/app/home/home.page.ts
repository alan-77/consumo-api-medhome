import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  AlertController,
  IonContent,
  IonHeader,
  IonIcon,
  IonRefresher,
  IonRefresherContent,
  IonSearchbar,
  IonSegment,
  IonSegmentButton,
  IonSpinner,
  IonButton,
  ToastController,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  calendarOutline,
  callOutline,
  checkmarkOutline,
  closeOutline,
  documentTextOutline,
  locationOutline,
  logOutOutline,
  medkitOutline,
  searchOutline,
  timeOutline,
} from 'ionicons/icons';

import { Agendamento, ApiService, Profissional, StatusAgendamento, mensagemDeErro } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { dataHoraBR, iniciais, mascaraTelefone, moeda } from '../core/formato';

@Component({
  selector: 'app-home',
  templateUrl: './home.page.html',
  styleUrls: ['./home.page.scss'],
  standalone: true,
  imports: [
    IonHeader,
    IonContent,
    IonIcon,
    IonButton,
    IonRefresher,
    IonRefresherContent,
    IonSearchbar,
    IonSegment,
    IonSegmentButton,
    IonSpinner,
  ],
})
export class HomePage {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private router = inject(Router);
  private alerta = inject(AlertController);
  private toast = inject(ToastController);

  readonly usuario = this.auth.usuario;
  readonly ehProfissional = computed(() => this.usuario()?.tipo === 'profissional');
  readonly primeiroNome = computed(() => this.usuario()?.nome.split(' ')[0] ?? '');

  aba = signal<'profissionais' | 'agendamentos' | 'pendentes' | 'todas'>('profissionais');
  busca = signal('');
  carregando = signal(true);
  profissionais = signal<Profissional[]>([]);
  agendamentos = signal<Agendamento[]>([]);
  respondendo = signal<number | null>(null);

  readonly profissionaisFiltrados = computed(() => {
    const termo = this.normalizar(this.busca().trim());
    const lista = this.profissionais();
    if (!termo) return lista;
    return lista.filter((p) =>
      this.normalizar([p.nome, p.registro_profissional, ...p.servicos.map((s) => s.nome)].join(' ')).includes(termo),
    );
  });

  readonly pendentes = computed(() => this.agendamentos().filter((a) => a.status === 'pendente'));

  readonly listaSolicitacoes = computed(() =>
    this.aba() === 'pendentes' ? this.pendentes() : this.agendamentos(),
  );

  readonly moeda = moeda;
  readonly dataHoraBR = dataHoraBR;
  readonly iniciais = iniciais;
  readonly telefone = mascaraTelefone;

  constructor() {
    addIcons({
      calendarOutline,
      callOutline,
      checkmarkOutline,
      closeOutline,
      documentTextOutline,
      locationOutline,
      logOutOutline,
      medkitOutline,
      searchOutline,
      timeOutline,
    });
  }

  ionViewWillEnter() {
    if (this.ehProfissional() && !['pendentes', 'todas'].includes(this.aba())) {
      this.aba.set('pendentes');
    }
    this.carregar();
  }

  carregar(evento?: CustomEvent) {
    const fim = () => {
      this.carregando.set(false);
      (evento?.target as HTMLIonRefresherElement | undefined)?.complete();
    };

    this.api.listarAgendamentos().subscribe({
      next: (lista) => {
        this.agendamentos.set(lista);
        if (this.ehProfissional()) fim();
      },
      error: (e) => {
        fim();
        this.avisar(mensagemDeErro(e), 'danger');
      },
    });

    if (!this.ehProfissional()) {
      this.api.listarProfissionais().subscribe({
        next: (lista) => {
          // Quem tem serviços aparece primeiro
          this.profissionais.set([...lista].sort((a, b) => b.servicos.length - a.servicos.length));
          fim();
        },
        error: (e) => {
          fim();
          this.avisar(mensagemDeErro(e), 'danger');
        },
      });
    }
  }

  trocarAba(evento: CustomEvent) {
    this.aba.set(evento.detail.value);
  }

  menorPreco(p: Profissional): string {
    const precos = p.servicos.map((s) => Number(s.preco));
    return precos.length ? moeda(Math.min(...precos)) : '';
  }

  agendar(p: Profissional) {
    this.router.navigate(['/agendar-consulta'], { queryParams: { cuidadorId: p.id } });
  }

  rotuloStatus(status: StatusAgendamento): string {
    return {
      pendente: 'Aguardando',
      aceito: 'Confirmado',
      recusado: 'Recusado',
      cancelado: 'Cancelado',
      concluido: 'Concluído',
    }[status];
  }

  servicosDe(a: Agendamento): string {
    return a.itens.map((i) => i.servico_nome).join(', ');
  }

  async responder(a: Agendamento, acao: 'aceitar' | 'recusar' | 'cancelar') {
    if (acao !== 'aceitar') {
      const textos = {
        recusar: { titulo: 'Recusar solicitação?', botao: 'Recusar' },
        cancelar: { titulo: 'Cancelar agendamento?', botao: 'Cancelar agendamento' },
      }[acao];
      const confirmar = await this.alerta.create({
        header: textos.titulo,
        message: 'Essa ação não pode ser desfeita.',
        buttons: [
          { text: 'Voltar', role: 'cancel' },
          { text: textos.botao, role: 'confirm', cssClass: 'alerta-perigo' },
        ],
      });
      await confirmar.present();
      const { role } = await confirmar.onDidDismiss();
      if (role !== 'confirm') return;
    }

    this.respondendo.set(a.id);
    this.api.responderAgendamento(a.id, acao).subscribe({
      next: (atualizado) => {
        this.respondendo.set(null);
        this.agendamentos.update((lista) => lista.map((x) => (x.id === a.id ? atualizado : x)));
        const msg = { aceitar: 'Atendimento confirmado!', recusar: 'Solicitação recusada.', cancelar: 'Agendamento cancelado.' }[acao];
        this.avisar(msg, acao === 'aceitar' ? 'success' : 'medium');
      },
      error: (e) => {
        this.respondendo.set(null);
        this.avisar(mensagemDeErro(e), 'danger');
      },
    });
  }

  async sair() {
    const confirmar = await this.alerta.create({
      header: 'Sair da conta?',
      buttons: [
        { text: 'Ficar', role: 'cancel' },
        { text: 'Sair', role: 'confirm' },
      ],
    });
    await confirmar.present();
    const { role } = await confirmar.onDidDismiss();
    if (role === 'confirm') this.auth.logout();
  }

  private async avisar(message: string, color: string) {
    const t = await this.toast.create({ message, color, duration: 2200, position: 'bottom' });
    t.present();
  }

  private normalizar(texto: string): string {
    return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  }
}
