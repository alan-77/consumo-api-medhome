import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonFooter,
  IonHeader,
  IonIcon,
  IonInput,
  IonSpinner,
  IonTextarea,
  IonTitle,
  IonToolbar,
  ToastController,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { addOutline, checkmarkCircle, ellipseOutline, locationOutline } from 'ionicons/icons';

import { ApiService, Endereco, Profissional, Servico, mensagemDeErro } from '../core/api.service';
import { iniciais, moeda } from '../core/formato';

interface Dia {
  iso: string;
  semana: string;
  dia: string;
  mes: string;
}

@Component({
  selector: 'app-agendar-consulta',
  templateUrl: './agendar-consulta.page.html',
  styleUrls: ['./agendar-consulta.page.scss'],
  standalone: true,
  imports: [
    ReactiveFormsModule,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonTitle,
    IonContent,
    IonFooter,
    IonButton,
    IonIcon,
    IonInput,
    IonTextarea,
    IonSpinner,
  ],
})
export class AgendarConsultaPage {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private api = inject(ApiService);
  private toast = inject(ToastController);
  private cdr = inject(ChangeDetectorRef);

  readonly moeda = moeda;
  readonly iniciais = iniciais;

  profissional: Profissional | null = null;
  enderecos: Endereco[] = [];
  carregando = true;
  erroCarregar = '';

  dias: Dia[] = this.proximosDiasUteis(14);
  dataSelecionada: string | null = null;
  horarios: string[] = [];
  carregandoHorarios = false;
  horarioSelecionado: string | null = null;
  servicosSelecionados: number[] = [];
  enderecoSelecionadoId: number | null = null;
  novoEndereco = false;
  salvandoEndereco = false;
  enviando = false;

  observacao = new FormControl('', { nonNullable: true });

  enderecoForm = this.fb.nonNullable.group({
    apelido: [''],
    rua: ['', Validators.required],
    numero: ['', Validators.required],
    complemento: [''],
    bairro: ['', Validators.required],
    cidade: ['Floriano', Validators.required],
  });

  constructor() {
    addIcons({ addOutline, checkmarkCircle, ellipseOutline, locationOutline });
  }

  ionViewWillEnter() {
    const id = Number(this.route.snapshot.queryParamMap.get('cuidadorId'));
    if (!id) {
      this.router.navigateByUrl('/home');
      return;
    }
    this.carregando = true;
    this.api.buscarProfissional(id).subscribe({
      next: (p) => {
        this.profissional = p;
        this.carregando = false;
        this.cdr.markForCheck();
      },
      error: (e) => {
        this.erroCarregar = mensagemDeErro(e);
        this.carregando = false;
        this.cdr.markForCheck();
      },
    });
    this.carregarEnderecos();
  }

  private carregarEnderecos(selecionar?: number) {
    this.api.listarEnderecos().subscribe((lista) => {
      this.enderecos = lista;
      this.novoEndereco = lista.length === 0;
      this.enderecoSelecionadoId = selecionar ?? this.enderecoSelecionadoId ?? lista[0]?.id ?? null;
      this.cdr.markForCheck();
    });
  }

  // --- Data e horário ---
  selecionarData(iso: string) {
    if (!this.profissional) return;
    this.dataSelecionada = iso;
    this.horarioSelecionado = null;
    this.carregandoHorarios = true;
    this.api.horariosLivres(this.profissional.id, iso).subscribe({
      next: (h) => {
        this.horarios = h;
        this.carregandoHorarios = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.horarios = [];
        this.carregandoHorarios = false;
        this.cdr.markForCheck();
      },
    });
  }

  // --- Serviços ---
  alternarServico(s: Servico) {
    this.servicosSelecionados = this.servicosSelecionados.includes(s.id)
      ? this.servicosSelecionados.filter((id) => id !== s.id)
      : [...this.servicosSelecionados, s.id];
  }

  get servicosEscolhidos(): Servico[] {
    return this.profissional?.servicos.filter((s) => this.servicosSelecionados.includes(s.id)) ?? [];
  }

  get total(): number {
    return this.servicosEscolhidos.reduce((soma, s) => soma + Number(s.preco), 0);
  }

  // --- Endereço ---
  salvarEndereco() {
    if (this.enderecoForm.invalid) {
      this.enderecoForm.markAllAsTouched();
      return;
    }
    this.salvandoEndereco = true;
    this.api.criarEndereco(this.enderecoForm.getRawValue()).subscribe({
      next: (e) => {
        this.salvandoEndereco = false;
        this.enderecoForm.reset();
        this.carregarEnderecos(e.id);
      },
      error: (e) => {
        this.salvandoEndereco = false;
        this.cdr.markForCheck();
        this.avisar(mensagemDeErro(e), 'danger');
      },
    });
  }

  // --- Confirmação ---
  get pendencia(): string {
    if (!this.dataSelecionada) return 'Escolha a data';
    if (!this.horarioSelecionado) return 'Escolha o horário';
    if (!this.servicosSelecionados.length) return 'Escolha ao menos um serviço';
    if (!this.enderecoSelecionadoId) return 'Escolha o endereço';
    return '';
  }

  confirmar() {
    if (this.pendencia || !this.profissional) return;

    this.enviando = true;
    this.api
      .criarAgendamento({
        profissional: this.profissional.id,
        endereco: this.enderecoSelecionadoId,
        data_hora: `${this.dataSelecionada}T${this.horarioSelecionado}:00-03:00`,
        servicos: this.servicosSelecionados,
        observacao: this.observacao.value.trim(),
      })
      .subscribe({
        next: async () => {
          this.enviando = false;
          await this.router.navigateByUrl('/home', { replaceUrl: true });
          this.avisar('Solicitação enviada! Acompanhe em "Meus agendamentos".', 'success');
        },
        error: (e) => {
          this.enviando = false;
          this.cdr.markForCheck();
          this.avisar(mensagemDeErro(e), 'danger');
          if (this.dataSelecionada) this.selecionarData(this.dataSelecionada);
        },
      });
  }

  private async avisar(message: string, color: string) {
    const t = await this.toast.create({ message, color, duration: 2600, position: 'bottom' });
    t.present();
  }

  private proximosDiasUteis(qtd: number): Dia[] {
    const dias: Dia[] = [];
    const d = new Date();
    while (dias.length < qtd) {
      if (d.getDay() >= 1 && d.getDay() <= 5) {
        const p = (n: number) => String(n).padStart(2, '0');
        dias.push({
          iso: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`,
          semana: d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', ''),
          dia: p(d.getDate()),
          mes: d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''),
        });
      }
      d.setDate(d.getDate() + 1);
    }
    return dias;
  }
}
