from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models
 
from apps.usuarios.models import TipoUsuario



class Profissional(models.Model):
 
    usuario = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='profissional',
        limit_choices_to={'tipo': TipoUsuario.PROFISSIONAL},
    )
    registro_profissional = models.CharField(
        'registro profissional',
        max_length=50,
        unique=True,
        help_text='Ex.: COREN-PI 123456',
    )
    disponivel = models.BooleanField(
        'disponível para atendimento',
        default=False,
    )
 
    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True)
 
    class Meta:
        verbose_name = 'profissional'
        verbose_name_plural = 'profissionais'
        ordering = ['usuario__nome']
 
    def __str__(self):
        return f'{self.usuario.nome} - {self.registro_profissional}'
 
    def clean(self):
        if self.usuario_id and self.usuario.tipo != TipoUsuario.PROFISSIONAL:
            raise ValidationError(
                {'usuario': 'O usuário precisa ser do tipo profissional.'}
            )
 
class Servico(models.Model):
    nome = models.CharField(max_length=100)
    descricao = models.CharField(max_length=255, blank=True)
    preco = models.DecimalField(max_digits=8, decimal_places=2)
    ativo = models.BooleanField(default=True)
    profissional = models.ForeignKey(
            Profissional,
            on_delete=models.CASCADE,
            related_name='servicos',  
        )
    def __str__(self):
        return self.nome