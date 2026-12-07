import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  IonButton,
  IonContent,
  IonIcon,
  IonInput,
  IonInputPasswordToggle,
  IonSpinner,
  ToastController,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { heartOutline, homeOutline, medkitOutline, personOutline } from 'ionicons/icons';

import { mensagemDeErro } from '../core/api.service';
import { AuthService } from '../core/auth.service';

/** Contas criadas pelo comando `python manage.py seed_demo` no back-end. */
const DEMO = {
  paciente: 'professor@medhome.com',
  profissional: 'enfermeira@medhome.com',
  senha: 'medhome123',
};

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, IonContent, IonInput, IonInputPasswordToggle, IonButton, IonIcon, IonSpinner],
})
export class LoginPage {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private auth = inject(AuthService);
  private toast = inject(ToastController);

  carregando = signal(false);
  erro = signal('');

  loginForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    senha: ['', [Validators.required]],
  });

  constructor() {
    addIcons({ heartOutline, homeOutline, medkitOutline, personOutline });
  }

  ionViewWillEnter() {
    this.erro.set('');
    this.carregando.set(false);
  }

  entrarComo(tipo: 'paciente' | 'profissional') {
    this.loginForm.setValue({ email: DEMO[tipo], senha: DEMO.senha });
    this.onSubmit();
  }

  onSubmit() {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      this.erro.set('Informe um e-mail válido e a senha.');
      return;
    }

    const { email, senha } = this.loginForm.getRawValue();
    this.carregando.set(true);
    this.erro.set('');

    this.auth.login(email, senha).subscribe({
      next: async (res) => {
        this.carregando.set(false);
        this.loginForm.reset();
        await this.router.navigateByUrl('/home', { replaceUrl: true });
        const t = await this.toast.create({
          message: `Bem-vindo(a), ${res.usuario.nome.split(' ')[0]}!`,
          duration: 1800,
          color: 'secondary',
          position: 'bottom',
        });
        t.present();
      },
      error: (e) => {
        this.carregando.set(false);
        this.erro.set(mensagemDeErro(e));
      },
    });
  }
}
