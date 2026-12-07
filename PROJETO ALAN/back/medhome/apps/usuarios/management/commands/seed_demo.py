"""
Cria contas de demonstração para a apresentação.

    python manage.py seed_demo

Pode rodar quantas vezes quiser: não duplica nada e redefine as senhas.
"""
from datetime import date, datetime, time, timedelta
from decimal import Decimal

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from apps.agendamento.models import Agendamento, ItemAgendamento
from apps.profissionais.models import Profissional, Servico
from apps.usuarios.models import Endereco, Usuario

SENHA = 'medhome123'

PROFISSIONAIS = [
    {
        'email': 'enfermeira@medhome.com',
        'nome': 'Ana de Sousa',
        'cpf': '90000000001',
        'telefone': '89999990001',
        'sexo': 'feminino',
        'registro': 'COREN-PI 100001',
        'servicos': [
            ('Curativo', 'Troca e avaliação de curativos', '60.00'),
            ('Aplicação de injetável', 'Medicação intramuscular ou subcutânea', '45.00'),
            ('Aferição de sinais vitais', 'Pressão, glicemia e saturação', '35.00'),
        ],
    },
    {
        'email': 'cuidador@medhome.com',
        'nome': 'Carlos Lima',
        'cpf': '90000000002',
        'telefone': '89999990002',
        'sexo': 'masculino',
        'registro': 'COREN-PI 100002',
        'servicos': [
            ('Acompanhamento domiciliar', 'Visita de 1 hora', '120.00'),
            ('Banho assistido', 'Higiene pessoal com segurança', '70.00'),
        ],
    },
    {
        'email': 'fisio@medhome.com',
        'nome': 'Juliana Costa',
        'cpf': '90000000003',
        'telefone': '89999990003',
        'sexo': 'feminino',
        'registro': 'CREFITO-14 100003',
        'servicos': [
            ('Fisioterapia motora', 'Sessão de 50 minutos', '90.00'),
            ('Fisioterapia respiratória', 'Sessão de 40 minutos', '85.00'),
        ],
    },
]


class Command(BaseCommand):
    help = 'Cria contas de demonstração (paciente, profissionais e admin).'

    def _usuario(self, email, **dados):
        usuario, _ = Usuario.objects.get_or_create(email=email, defaults=dados)
        for campo, valor in dados.items():
            setattr(usuario, campo, valor)
        usuario.is_active = True
        usuario.set_password(SENHA)
        usuario.save()
        return usuario

    @transaction.atomic
    def handle(self, *args, **options):
        admin = self._usuario(
            'admin@medhome.com', nome='Administrador', tipo='paciente',
            is_staff=True, is_superuser=True,
        )

        paciente = self._usuario(
            'professor@medhome.com', nome='Professor Avaliador', tipo='paciente',
            cpf='90000000000', telefone='89999990000', sexo='masculino',
            data_nascimento=date(1985, 5, 20),
        )
        endereco, _ = Endereco.objects.get_or_create(
            usuario=paciente, apelido='Casa',
            defaults={'rua': 'Rua Fernando Marques', 'numero': '120',
                      'bairro': 'Centro', 'cidade': 'Floriano'},
        )

        primeiro = None
        for dados in PROFISSIONAIS:
            usuario = self._usuario(
                dados['email'], nome=dados['nome'], tipo='profissional', cpf=dados['cpf'],
                telefone=dados['telefone'], sexo=dados['sexo'],
            )
            Endereco.objects.get_or_create(
                usuario=usuario, apelido='Casa',
                defaults={'rua': 'Av. Getúlio Vargas', 'numero': '500',
                          'bairro': 'Centro', 'cidade': 'Floriano'},
            )
            profissional, _ = Profissional.objects.update_or_create(
                usuario=usuario,
                defaults={'registro_profissional': dados['registro'], 'disponivel': True},
            )
            for nome, descricao, preco in dados['servicos']:
                Servico.objects.update_or_create(
                    profissional=profissional, nome=nome,
                    defaults={'descricao': descricao, 'preco': Decimal(preco), 'ativo': True},
                )
            primeiro = primeiro or profissional

        # Uma solicitação pendente para a enfermeira ter algo na tela
        if not Agendamento.objects.filter(paciente=paciente, profissional=primeiro).exists():
            dia = timezone.localdate() + timedelta(days=2)
            while dia.weekday() >= 5:
                dia += timedelta(days=1)
            agendamento = Agendamento.objects.create(
                paciente=paciente,
                profissional=primeiro,
                endereco=endereco,
                data_hora=datetime.combine(dia, time(9, 0), tzinfo=timezone.get_current_timezone()),
                observacao='Portão azul, interfone 12.',
            )
            for servico in primeiro.servicos.all()[:2]:
                ItemAgendamento.objects.create(agendamento=agendamento, servico=servico)
            agendamento.atualizar_total()

        self.stdout.write(self.style.SUCCESS('Contas de demonstração prontas (senha: %s):' % SENHA))
        for email in ['professor@medhome.com'] + [p['email'] for p in PROFISSIONAIS] + [admin.email]:
            self.stdout.write(f'  {email}')
