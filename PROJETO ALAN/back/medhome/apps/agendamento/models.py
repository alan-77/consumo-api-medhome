from decimal import Decimal
from django.conf import settings
from django.db import models
from django.db.models import Q, Sum
 
 
class Agendamento(models.Model):
 
    paciente = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='agendamentos',
    )
    profissional = models.ForeignKey(
        'profissionais.Profissional',
        on_delete=models.PROTECT,
        related_name='agendamentos',
    )
    endereco = models.ForeignKey(
        'usuarios.Endereco',
        on_delete=models.PROTECT,
        related_name='agendamentos',
    )
 
    data_hora = models.DateTimeField('data e horário')
    observacao = models.CharField('observação', max_length=300, blank=True)
    valor_total = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    status = models.CharField(max_length=20, default='pendente')
 
    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True)
 
    class Meta:
        ordering = ['-data_hora']
        constraints = [
            models.UniqueConstraint(
                fields=['profissional', 'data_hora'],
                condition=Q(status__in=['pendente', 'aceito']),
                name='unico_agendamento_ativo_por_horario',
            ),
        ]
 
    def __str__(self):
        return f'{self.paciente.nome} com {self.profissional.usuario.nome} em {self.data_hora:%d/%m/%Y %H:%M}'
 
    def calcular_total(self):
        return self.itens.aggregate(total=Sum('preco_cobrado'))['total'] or Decimal('0.00')
 
    def atualizar_total(self):
        self.valor_total = self.calcular_total()
        self.save(update_fields=['valor_total', 'atualizado_em'])
 
    def _mudar_status(self, novo):
        self.status = novo
        self.save(update_fields=['status', 'atualizado_em'])
 
    def aceitar(self):
        self._mudar_status('aceito')
 
    def recusar(self):
        self._mudar_status('recusado')
 
    def cancelar(self):
        self._mudar_status('cancelado')
 
    def concluir(self):
        self._mudar_status('concluido')
 
 
class ItemAgendamento(models.Model):
 
    agendamento = models.ForeignKey(
        Agendamento,
        on_delete=models.CASCADE,
        related_name='itens',
    )
    servico = models.ForeignKey(
        'profissionais.Servico',
        on_delete=models.PROTECT,
        related_name='itens_agendamento',
    )
    preco_cobrado = models.DecimalField(max_digits=8, decimal_places=2, blank=True)
 
    def save(self, *args, **kwargs):
        if self.preco_cobrado is None:
            self.preco_cobrado = self.servico.preco
        super().save(*args, **kwargs)
 