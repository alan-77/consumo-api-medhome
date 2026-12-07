import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  IonButton,
  IonContent,
  IonIcon,
  IonInput,
  IonRadio,
  IonRadioGroup,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  addOutline,
  arrowBackOutline,
  arrowForwardOutline,
  callOutline,
  documentTextOutline,
  keyOutline,
  medkitOutline,
  personCircleOutline,
  trashOutline,
} from 'ionicons/icons';

import { CadastroService } from './cadastro.service';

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
    IonRadioGroup,
    IonRadio,
  ],
})
export class CadastroPage {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private cadastroService = inject(CadastroService);

  tipo: TipoCadastro | null = null;

  form = this.fb.nonNullable.group({
    nome: ['', Validators.required],
    cpf: ['', Validators.required],
    nascimento: ['', Validators.required],
    sexo: ['', Validators.required],
    telefone: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    endereco: this.fb.nonNullable.group({
    apelido: [''],
    rua: ['', Validators.required],
    numero: ['', Validators.required],
    complemento: [''],
    bairro: ['', Validators.required],
    cidade: ['', Validators.required],
  }),
    registro: [''],
    servicos: this.fb.array([this.novoServico()]),
    senha: ['', [Validators.required, Validators.minLength(7)]],
  });

  constructor() {
    addIcons({
      addOutline,
      arrowBackOutline,
      arrowForwardOutline,
      callOutline,
      documentTextOutline,
      keyOutline,
      medkitOutline,
      personCircleOutline,
      trashOutline,
    });
  }

  get ehProfissional() {
    return this.tipo === 'profissional';
  }

  get titulo() {
    return `Cadastro de ${this.tipo}`;
  }

  get servicos() {
    return this.form.controls.servicos;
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
    this.servicos.removeAt(indice);
  }

  selecionarTipo(tipo: TipoCadastro) {
    this.tipo = tipo;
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

  cadastrar() {
  if (this.form.invalid) return;

  const { nascimento, registro, servicos, cpf, telefone, ...base } =
    this.form.getRawValue();

  const d = nascimento.replace(/\D/g, '');
  const dataIso = `${d.slice(4, 8)}-${d.slice(2, 4)}-${d.slice(0, 2)}`;

  const paciente = {
    ...base,
    cpf: cpf.replace(/\D/g, ''),
    telefone: telefone.replace(/\D/g, ''),
    data_nascimento: dataIso, 
  };

  const requisicao = this.ehProfissional
    ? this.cadastroService.cadastrarProfissional({
        ...paciente,
        registro_profissional: registro,
        servicos,
      })
    : this.cadastroService.cadastrarPaciente(paciente);

  requisicao.subscribe(() => this.router.navigateByUrl('/login'));
}
}