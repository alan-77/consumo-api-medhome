import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  IonButton,
  IonContent,
  IonIcon,
  IonInput,
  IonInputPasswordToggle,
  IonRadio,
  IonRadioGroup,
  IonSpinner,
  ToastController,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  addOutline,
  arrowBackOutline,
  chevronForwardOutline,
  callOutline,
  documentTextOutline,
  homeOutline,
  keyOutline,
  medkitOutline,
  personOutline,
  trashOutline,
} from 'ionicons/icons';

import { ApiService, mensagemDeErro } from '../core/api.service';
import { mascaraCpf, mascaraData, mascaraTelefone } from '../core/formato';

type TipoCadastro = 'paciente' | 'profissional';

@Component({
  selector: 'app-cadastro',
  templateUrl: './cadastro.page.html',
  styleUrls: ['./cadastro.page.scss'],
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    IonContent,
    IonButton,
    IonIcon,
    IonInput,
    IonInputPasswordToggle,
    IonRadioGroup,
    IonRadio,
    IonSpinner,
  ],
})
export class CadastroPage {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private api = inject(ApiService);
  private toast = inject(ToastController);

  tipo: TipoCadastro | null = null;
  enviando = signal(false);
  erro = signal('');

  form = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.minLength(3)]],
    cpf: ['', [Validators.required, Validators.pattern(/^\d{3}\.\d{3}\.\d{3}-\d{2}$/)]],
    nascimento: ['', [Validators.required, Validators.pattern(/^\d{2}\/\d{2}\/\d{4}$/)]],
    sexo: ['', Validators.required],
    telefone: ['', [Validators.required, Validators.minLength(14)]],
    email: ['', [Validators.required, Validators.email]],
    endereco: this.fb.nonNullable.group({
      apelido: [''],
      rua: ['', Validators.required],
      numero: ['', Validators.required],
      complemento: [''],
      bairro: ['', Validators.required],
      cidade: ['Floriano', Validators.required],
    }),
    registro: [''],
    servicos: this.fb.array([this.novoServico()]),
    senha: ['', [Validators.required, Validators.minLength(7)]],
  });

  constructor() {
    addIcons({
      addOutline,
      arrowBackOutline,
      chevronForwardOutline,
      callOutline,
      documentTextOutline,
      homeOutline,
      keyOutline,
      medkitOutline,
      personOutline,
      trashOutline,
    });
  }

  get ehProfissional() {
    return this.tipo === 'profissional';
  }

  get servicos() {
    return this.form.controls.servicos;
  }

  invalido(caminho: string): boolean {
    const c = this.form.get(caminho);
    return !!c && c.invalid && c.touched;
  }

  private novoServico() {
    return this.fb.nonNullable.group({
      nome: ['', Validators.required],
      preco: ['', Validators.required],
    });
  }

  adicionarServico() {
    this.servicos.push(this.novoServico());
  }

  removerServico(indice: number) {
    if (this.servicos.length > 1) this.servicos.removeAt(indice);
  }

  selecionarTipo(tipo: TipoCadastro) {
    this.tipo = tipo;
    this.erro.set('');
    this.form.reset();
    this.servicos.clear();

    const registro = this.form.controls.registro;
    if (tipo === 'profissional') {
      this.adicionarServico();
      registro.setValidators(Validators.required);
    } else {
      registro.clearValidators();
    }
    registro.updateValueAndValidity();
  }

  voltar() {
    this.tipo = null;
  }

  mascarar(campo: 'cpf' | 'telefone' | 'nascimento', evento: CustomEvent) {
    const valor = String(evento.detail.value ?? '');
    const formatado =
      campo === 'cpf' ? mascaraCpf(valor) : campo === 'telefone' ? mascaraTelefone(valor) : mascaraData(valor);
    this.form.controls[campo].setValue(formatado);
    const alvo = evento.target as HTMLIonInputElement;
    if (alvo) alvo.value = formatado;
  }

  cadastrar() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.erro.set('Confira os campos destacados em vermelho.');
      return;
    }

    const { nascimento, registro, servicos, cpf, telefone, email, ...base } = this.form.getRawValue();
    const [dia, mes, ano] = nascimento.split('/');

    const paciente = {
      ...base,
      email: email.trim().toLowerCase(),
      cpf: cpf.replace(/\D/g, ''),
      telefone: telefone.replace(/\D/g, ''),
      data_nascimento: `${ano}-${mes}-${dia}`,
    };

    const requisicao = this.ehProfissional
      ? this.api.cadastrarProfissional({ ...paciente, registro_profissional: registro, servicos })
      : this.api.cadastrarPaciente(paciente);

    this.enviando.set(true);
    this.erro.set('');
    requisicao.subscribe({
      next: async () => {
        this.enviando.set(false);
        await this.router.navigateByUrl('/login', { replaceUrl: true });
        const t = await this.toast.create({
          message: 'Conta criada! Agora é só entrar com seu e-mail e senha.',
          duration: 2500,
          color: 'success',
          position: 'bottom',
        });
        t.present();
        this.tipo = null;
      },
      error: (e) => {
        this.enviando.set(false);
        this.erro.set(mensagemDeErro(e));
      },
    });
  }
}
