from django.db import transaction
from rest_framework import serializers
from rest_framework.validators import UniqueValidator
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
 
from apps.profissionais.models import Profissional
 
from .models import Endereco, TipoUsuario, Usuario

class EnderecoCadastroSerializer(serializers.ModelSerializer):
    class Meta:
        model = Endereco
        fields = ['apelido', 'rua', 'numero', 'complemento', 'bairro', 'cidade']

class UsuarioSerializer(serializers.ModelSerializer):
    """Dados do usuário logado (somente leitura)."""
 
    class Meta:
        model = Usuario
        fields = ['id', 'nome', 'email', 'tipo', 'cpf', 'data_nascimento', 'sexo', 'telefone']
        read_only_fields = fields
 
 
class LoginSerializer(TokenObtainPairSerializer):
    """Login por e-mail e senha. Devolve também os dados do usuário (inclui o tipo)."""
 
    def validate(self, attrs):
        dados = super().validate(attrs)
        dados['usuario'] = UsuarioSerializer(self.user).data
        return dados
 
 
class CadastroPacienteSerializer(serializers.ModelSerializer):
    senha = serializers.CharField(write_only=True, min_length=7)
    cpf = serializers.CharField(
        min_length=11,
        max_length=11,
        validators=[
            UniqueValidator(
                queryset=Usuario.objects.all(),
                message='Já existe um usuário com esse CPF.',
            )
        ],
    )
    telefone = serializers.CharField(min_length=10, max_length=11)
    data_nascimento = serializers.DateField(input_formats=['%d/%m/%Y', 'iso-8601'])
    endereco = EnderecoCadastroSerializer(write_only=True)  

    class Meta:
        model = Usuario
        fields = [
            'id', 'nome', 'cpf', 'data_nascimento', 'sexo',
            'telefone', 'email', 'senha', 'endereco',
        ]
        extra_kwargs = {'sexo': {'required': True, 'allow_blank': False}}

    @transaction.atomic
    def create(self, validated_data):
        senha = validated_data.pop('senha')
        endereco = validated_data.pop('endereco')
        usuario = Usuario.objects.create_user(
            password=senha,
            tipo=TipoUsuario.PACIENTE,
            **validated_data,
        )
        Endereco.objects.create(usuario=usuario, **endereco)
        return usuario
 
class CadastroProfissionalSerializer(CadastroPacienteSerializer):
    registro_profissional = serializers.CharField(
        max_length=50,
        write_only=True,
        validators=[
            UniqueValidator(
                queryset=Profissional.objects.all(),
                message='Já existe um profissional com esse registro.',
            )
        ],
    )
 
    class Meta(CadastroPacienteSerializer.Meta):
        fields = CadastroPacienteSerializer.Meta.fields + [
            'registro_profissional',
        ]
 
    @transaction.atomic
    def create(self, validated_data):
        registro = validated_data.pop('registro_profissional')
        endereco = validated_data.pop('endereco')
        usuario = Usuario.objects.create_user(
            password=validated_data.pop('senha'),
            tipo=TipoUsuario.PROFISSIONAL,
            **validated_data,
        )
        Endereco.objects.create(usuario=usuario, **endereco)
        Profissional.objects.create(usuario=usuario, registro_profissional=registro)
        return usuario
 
 
class EnderecoSerializer(serializers.ModelSerializer):
    endereco_completo = serializers.ReadOnlyField()
 
    class Meta:
        model = Endereco
        fields = ['apelido', 'rua', 'numero', 'complemento', 'bairro', 'cidade']
 
    def create(self, validated_data):
        # O dono do endereço é sempre o usuário logado
        validated_data['usuario'] = self.context['request'].user
        return super().create(validated_data)

