import { Component, inject } from '@angular/core';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonCheckbox,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonList,
  IonNote,
  IonRadio,
  IonRadioGroup,
  IonSelect,
  IonSelectOption,
  IonTextarea,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { addOutline } from 'ionicons/icons';

interface Servico {
  id: number;
  nome: string;
  descricao: string;
  preco: number;
}

interface Endereco {
  id: string;
  apelido: string;
  rua: string;
  numero: string;
  complemento?: string;
  bairro: string;
  cidade: string;
}

interface Horario {
  hora: string;
  disponivel: boolean;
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
    IonSelect,
    IonSelectOption,
    IonButton,
    IonIcon,
    IonList,
    IonItem,
    IonCheckbox,
    IonNote,
    IonRadioGroup,
    IonRadio,
    IonInput,
    IonTextarea,
  ],
})
export class AgendarConsultaPage {
  private fb = inject(FormBuilder);
  private router = inject(Router);

  // TODO: carregar da API (ex.: pelo id do cuidador vindo da rota)
  cuidador = { nome: 'Ana de Sousa', especialidade: 'Enfermeira' };

  // Serviços oferecidos por esse cuidador (exemplo)
  servicos: Servico[] = [
    { id: 1, nome: 'Curativo', descricao: 'Troca e avaliação de curativos', preco: 60 },
    { id: 2, nome: 'Aplicação de injetável', descricao: 'Medicação intramuscular ou subcutânea', preco: 45 },
    { id: 3, nome: 'Aferição de sinais vitais', descricao: 'Pressão, glicemia e saturação', preco: 35 },
    { id: 4, nome: 'Acompanhamento domiciliar', descricao: 'Visita de 1 hora', preco: 120 },
  ];

  // Horários do dia (exemplo). Idealmente vêm da API conforme a data escolhida
  horarios: Horario[] = [
    { hora: '08:00', disponivel: true },
    { hora: '09:00', disponivel: true },
    { hora: '10:00', disponivel: false },
    { hora: '11:00', disponivel: true },
    { hora: '14:00', disponivel: true },
    { hora: '15:00', disponivel: false },
    { hora: '16:00', disponivel: true },
    { hora: '17:00', disponivel: true },
  ];

  // Endereços já cadastrados pelo usuário (deixe [] para testar o cenário sem endereço)
  enderecos: Endereco[] = [
    { id: '1', apelido: 'Casa', rua: 'Rua das Flores', numero: '120', bairro: 'Centro', cidade: 'Floriano' },
    { id: '2', apelido: 'Casa da mãe', rua: 'Av. Brasil', numero: '45', complemento: 'Apto 3', bairro: 'Irapuá', cidade: 'Floriano' },
  ];

  // Estado da tela
  dataMinima = this.hojeISO();
  dataMaxima = this.somarDiasISO(60); // só deixa agendar nos próximos 60 dias
  datasDisponiveis: string[] = []; // datas ('YYYY-MM-DD') em que o cuidador atende
  horariosDisponiveis: string[] = []; // horários livres da data escolhida
  datasCarregadas = false;
  dataSelecionada: string | null = null;
  horarioSelecionado: string | null = null;
  servicosSelecionados: number[] = [];
  enderecoSelecionadoId: string | null = null; // id do endereço ou 'novo'

  observacao = new FormControl('', { nonNullable: true });

  enderecoForm = this.fb.nonNullable.group({
    apelido: [''],
    rua: ['', Validators.required],
    numero: ['', Validators.required],
    complemento: [''],
    bairro: ['', Validators.required],
    cidade: ['', Validators.required],
  });

  constructor() {
    addIcons({ addOutline });
    this.carregarDatasDisponiveis();
  }

  // --- Datas disponíveis do cuidador ---
  carregarDatasDisponiveis() {
    // TODO: buscar na API as datas em que o cuidador atende, por exemplo:
    // this.api.datasDisponiveis(cuidadorId, this.dataMinima, this.dataMaxima)
    //   .subscribe((datas: string[]) => {
    //     this.datasDisponiveis = datas;
    //     this.datasCarregadas = true;
    //   });

    // Exemplo: o cuidador atende de segunda a sexta nos próximos 60 dias
    const datas: string[] = [];
    for (let i = 0; i <= 60; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      const diaSemana = d.getDay(); // 0 = domingo ... 6 = sábado
      if (diaSemana >= 1 && diaSemana <= 5) {
        datas.push(this.paraISO(d));
      }
    }

    this.datasDisponiveis = datas;
    this.datasCarregadas = true;
  }

  // Texto exibido na lista de datas. Ex.: "Sexta-feira, 04/12/2026"
  rotuloData(iso: string): string {
    const [ano, mes, dia] = iso.split('-').map(Number);
    const data = new Date(ano, mes - 1, dia);
    const semana = data.toLocaleDateString('pt-BR', { weekday: 'long' });
    const p = (n: number) => String(n).padStart(2, '0');
    return `${semana.charAt(0).toUpperCase()}${semana.slice(1)}, ${p(dia)}/${p(mes)}/${ano}`;
  }

  // --- Data e horário ---
  selecionarData(valor: string | null) {
    this.dataSelecionada = valor || null;
    this.horarioSelecionado = null;

    // TODO: buscar na API os horários livres dessa data, por exemplo:
    // this.api.horariosDisponiveis(cuidadorId, this.dataSelecionada)
    //   .subscribe((horas: string[]) => (this.horariosDisponiveis = horas));

    // Exemplo: usa a lista fixa e mostra só os horários livres
    this.horariosDisponiveis = this.dataSelecionada
      ? this.horarios.filter((h) => h.disponivel).map((h) => h.hora)
      : [];
  }

  selecionarHorario(hora: string | null) {
    this.horarioSelecionado = hora || null;
  }

  // --- Serviços ---
  alternarServico(id: number, event: CustomEvent) {
    const marcado = event.detail.checked as boolean;
    if (marcado && !this.servicosSelecionados.includes(id)) {
      this.servicosSelecionados = [...this.servicosSelecionados, id];
    } else if (!marcado) {
      this.servicosSelecionados = this.servicosSelecionados.filter((s) => s !== id);
    }
  }

  get servicosEscolhidos(): Servico[] {
    return this.servicos.filter((s) => this.servicosSelecionados.includes(s.id));
  }

  get total(): number {
    return this.servicosEscolhidos.reduce((soma, s) => soma + s.preco, 0);
  }

  // --- Endereço ---
  get mostrarFormEndereco(): boolean {
    return this.enderecos.length === 0 || this.enderecoSelecionadoId === 'novo';
  }

  selecionarEndereco(event: CustomEvent) {
    this.enderecoSelecionadoId = event.detail.value;
  }

  descricaoEndereco(e: Endereco): string {
    const complemento = e.complemento ? ` - ${e.complemento}` : '';
    return `${e.rua}, ${e.numero}${complemento} - ${e.bairro}, ${e.cidade}`;
  }

  salvarEndereco() {
    if (this.enderecoForm.invalid) {
      this.enderecoForm.markAllAsTouched();
      return;
    }

    const v = this.enderecoForm.getRawValue();
    const novo: Endereco = {
      id: Date.now().toString(),
      apelido: v.apelido.trim() || 'Novo endereço',
      rua: v.rua,
      numero: v.numero,
      complemento: v.complemento || undefined,
      bairro: v.bairro,
      cidade: v.cidade,
    };

    // TODO: salvar o endereço na API
    this.enderecos = [...this.enderecos, novo];
    this.enderecoSelecionadoId = novo.id;
    this.enderecoForm.reset();
  }

  cancelarNovoEndereco() {
    this.enderecoSelecionadoId = null;
    this.enderecoForm.reset();
  }

  // --- Confirmação ---
  get podeConfirmar(): boolean {
    const enderecoValido =
      !!this.enderecoSelecionadoId && this.enderecoSelecionadoId !== 'novo';

    return (
      !!this.dataSelecionada &&
      !!this.horarioSelecionado &&
      this.servicosSelecionados.length > 0 &&
      enderecoValido
    );
  }

  confirmar() {
    if (!this.podeConfirmar) return;

    const agendamento = {
      data: this.dataSelecionada,
      horario: this.horarioSelecionado,
      servicos: this.servicosSelecionados,
      enderecoId: this.enderecoSelecionadoId,
      observacao: this.observacao.value.trim(),
      total: this.total,
    };

    // TODO: enviar `agendamento` para a API
    console.log('Agendamento:', agendamento);
    this.router.navigateByUrl('/home');
  }

  // --- Utilitários ---
  get dataBR(): string {
    if (!this.dataSelecionada) return '';
    const [ano, mes, dia] = this.dataSelecionada.split('-');
    return `${dia}/${mes}/${ano}`;
  }

  formatar(valor: number): string {
    return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  private paraISO(d: Date): string {
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }

  private hojeISO(): string {
    return this.paraISO(new Date());
  }

  private somarDiasISO(dias: number): string {
    const d = new Date();
    d.setDate(d.getDate() + dias);
    return this.paraISO(d);
  }
}
