from django.db import IntegrityError, transaction
from django.utils import timezone
from rest_framework import serializers
 
from apps.profissionais.models import Servico
 
from .models import Agendamento, ItemAgendamento
 
 
class ItemAgendamentoSerializer(serializers.ModelSerializer):
    servico_nome = serializers.CharField(source='servico.nome', read_only=True)
 
    class Meta:
        model = ItemAgendamento
        fields = ['id', 'servico', 'servico_nome', 'preco_cobrado']
 
 
class AgendamentoSerializer(serializers.ModelSerializer):
    """Leitura: usado nas listas do paciente e nas solicitações do cuidador."""
 
    paciente_nome = serializers.CharField(source='paciente.nome', read_only=True)
    paciente_telefone = serializers.CharField(source='paciente.telefone', read_only=True)
    profissional_nome = serializers.CharField(source='profissional.usuario.nome', read_only=True)
    endereco_completo = serializers.CharField(source='endereco.endereco_completo', read_only=True)
    itens = ItemAgendamentoSerializer(many=True, read_only=True)
 
    class Meta:
        model = Agendamento
        fields = [
            'id',
            'status',
            'data_hora',
            'observacao',
            'valor_total',
            'paciente_nome',
            'paciente_telefone',
            'profissional_nome',
            'endereco_completo',
            'itens',
        ]
        read_only_fields = fields
 
 
class AgendamentoCriarSerializer(serializers.ModelSerializer):
 
    servicos = serializers.PrimaryKeyRelatedField(
        many=True,
        write_only=True,
        allow_empty=False,
        queryset=Servico.objects.filter(ativo=True),
    )
 
    class Meta:
        model = Agendamento
        fields = [
            'id',
            'profissional',
            'endereco',
            'data_hora',
            'observacao',
            'servicos',
            'status',
            'valor_total',
        ]
        read_only_fields = ['id', 'status', 'valor_total']
 
    def get_fields(self):
        fields = super().get_fields()
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            fields['endereco'].queryset = request.user.enderecos.all()
        return fields
 
    def validate_data_hora(self, valor):
        if valor <= timezone.now():
            raise serializers.ValidationError('Escolha uma data e um horário futuros.')
        return valor
 
    def validate(self, attrs):
        profissional = attrs['profissional']
        for servico in attrs['servicos']:
            if servico.profissional_id != profissional.id:
                raise serializers.ValidationError(
                    {'servicos': 'Há serviços que não são oferecidos por esse profissional.'}
                )
        return attrs
 
    @transaction.atomic
    def create(self, validated_data):
        servicos = validated_data.pop('servicos')
        validated_data['paciente'] = self.context['request'].user
 
        try:
            with transaction.atomic():
                agendamento = Agendamento.objects.create(**validated_data)
        except IntegrityError:
            raise serializers.ValidationError(
                {'data_hora': 'Esse horário não está mais disponível.'}
            )
 
        ItemAgendamento.objects.bulk_create(
            [
                ItemAgendamento(
                    agendamento=agendamento,
                    servico=servico,
                    preco_cobrado=servico.preco, 
                )
                for servico in servicos
            ]
        )
        agendamento.atualizar_total()
        return agendamento
 