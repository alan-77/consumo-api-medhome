from rest_framework import serializers
 
from .models import Profissional, Servico
 
 
class ServicoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Servico
        fields = ['id', 'nome', 'descricao', 'preco', 'ativo']
 
    def create(self, validated_data):
        validated_data['profissional'] = self.context['request'].user.profissional
        return super().create(validated_data)
 
 
class ProfissionalSerializer(serializers.ModelSerializer):
    """Card do profissional na home do paciente."""
 
    nome = serializers.CharField(source='usuario.nome', read_only=True)
    telefone = serializers.CharField(source='usuario.telefone', read_only=True)
    servicos = serializers.SerializerMethodField()
 
    class Meta:
        model = Profissional
        fields = ['id', 'nome', 'telefone', 'registro_profissional', 'disponivel', 'servicos']
 
    def get_servicos(self, profissional):
        ativos = getattr(profissional, 'servicos_ativos', None)
        if ativos is None:
            ativos = profissional.servicos.filter(ativo=True)
        return ServicoSerializer(ativos, many=True).data
 
 
class DisponibilidadeSerializer(serializers.ModelSerializer):
 
    class Meta:
        model = Profissional
        fields = ['disponivel']
 