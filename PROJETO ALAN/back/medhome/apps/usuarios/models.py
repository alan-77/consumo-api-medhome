from django.contrib.auth.models import (
    AbstractBaseUser,
    BaseUserManager,
    PermissionsMixin,
)
from django.core.validators import RegexValidator
from django.db import models
from django.conf import settings
 
class TipoUsuario(models.TextChoices):
    PACIENTE = 'paciente', 'Paciente'
    PROFISSIONAL = 'profissional', 'Profissional'
 
 
class Sexo(models.TextChoices):
    MASCULINO = 'masculino', 'Masculino'
    FEMININO = 'feminino', 'Feminino'
 
class Endereco(models.Model):
    """Endereço cadastrado por um usuário (usado nos agendamentos)."""
 
    usuario = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='enderecos',
    )
    apelido = models.CharField(
        max_length=50,
        blank=True,
        help_text='Ex.: Casa, Casa da mãe',
    )
    rua = models.CharField(max_length=150)
    numero = models.CharField(max_length=10)
    complemento = models.CharField(max_length=100, blank=True)
    bairro = models.CharField(max_length=100)
    cidade = models.CharField(max_length=100)
 
    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True)
 
    class Meta:
        verbose_name = 'endereço'
        verbose_name_plural = 'endereços'
        ordering = ['apelido', 'rua']
 
    def __str__(self):
        return f'{self.apelido}: {self.endereco_completo}'
 
    def save(self, *args, **kwargs):
        if not self.apelido.strip():
            self.apelido = 'Novo endereço'
        super().save(*args, **kwargs)
 
    @property
    def endereco_completo(self):
        complemento = f' - {self.complemento}' if self.complemento else ''
        return f'{self.rua}, {self.numero}{complemento} - {self.bairro}, {self.cidade}'


class UsuarioManager(BaseUserManager):
    use_in_migrations = True
 
    def _criar(self, email, password, **extra):
        if not email:
            raise ValueError('O e-mail é obrigatório.')
 
        email = self.normalize_email(email)
        usuario = self.model(email=email, **extra)
        usuario.set_password(password) 
        usuario.save(using=self._db)
        return usuario
 
    def create_user(self, email, password=None, **extra):
        extra.setdefault('is_staff', False)
        extra.setdefault('is_superuser', False)
        return self._criar(email, password, **extra)
 
    def create_superuser(self, email, password=None, **extra):
        extra.setdefault('is_staff', True)
        extra.setdefault('is_superuser', True)
 
        if extra.get('is_staff') is not True:
            raise ValueError('O superusuário precisa ter is_staff=True.')
        if extra.get('is_superuser') is not True:
            raise ValueError('O superusuário precisa ter is_superuser=True.')
 
        return self._criar(email, password, **extra)
 
 
class Usuario(AbstractBaseUser, PermissionsMixin):
    """Usuário do sistema. O login é feito por e-mail."""
 
    email = models.EmailField('e-mail', unique=True)
    tipo = models.CharField(
        max_length=20,
        choices=TipoUsuario.choices,
        default=TipoUsuario.PACIENTE,
    )
 
    nome = models.CharField('nome completo', max_length=150)
    cpf = models.CharField(
        max_length=11,
        unique=True,
        null=True,
        blank=True,
        validators=[RegexValidator(r'^\d{11}$', 'O CPF deve ter 11 dígitos.')],
    )
    data_nascimento = models.DateField('data de nascimento', null=True, blank=True)
    sexo = models.CharField(max_length=10, choices=Sexo.choices, blank=True)
 
    # Contato
    telefone = models.CharField(
        max_length=11,
        blank=True,
        validators=[RegexValidator(r'^\d{10,11}$', 'O telefone deve ter 10 ou 11 dígitos.')],
    )
 
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True)
 
    objects = UsuarioManager()
 
    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['nome']  
 
    class Meta:
        verbose_name = 'usuário'
        verbose_name_plural = 'usuários'
        ordering = ['nome']
 
    def __str__(self):
        return f'{self.nome} ({self.email})'
 
    @property
    def eh_paciente(self):
        return self.tipo == TipoUsuario.PACIENTE
 
    @property
    def eh_profissional(self):
        return self.tipo == TipoUsuario.PROFISSIONAL
 