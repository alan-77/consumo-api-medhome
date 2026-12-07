from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.generics import ListCreateAPIView
from rest_framework.permissions import BasePermission, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Agendamento
from .serializers import AgendamentoCriarSerializer, AgendamentoSerializer


class EhPaciente(BasePermission):
    message = 'Apenas pacientes podem agendar atendimentos.'

    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.tipo == 'paciente'


class EhProfissional(BasePermission):
    message = 'Apenas profissionais podem responder solicitações.'

    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.tipo == 'profissional'


class AgendamentoListaCriarView(ListCreateAPIView):
    """
    GET  /api/agendamentos/ -> paciente: os agendamentos dele; profissional: as solicitações recebidas
    POST /api/agendamentos/ -> paciente cria um agendamento
    """

    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsAuthenticated(), EhPaciente()]
        return [IsAuthenticated()]

    def get_serializer_class(self):
        return AgendamentoCriarSerializer if self.request.method == 'POST' else AgendamentoSerializer

    def get_queryset(self):
        usuario = self.request.user
        qs = Agendamento.objects.select_related(
            'paciente', 'profissional__usuario', 'endereco'
        ).prefetch_related('itens__servico')
        if usuario.tipo == 'profissional':
            return qs.filter(profissional__usuario=usuario)
        return qs.filter(paciente=usuario)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        agendamento = serializer.save()
        resposta = AgendamentoSerializer(agendamento, context=self.get_serializer_context())
        return Response(resposta.data, status=status.HTTP_201_CREATED)


class ResponderAgendamentoView(APIView):
    """PATCH /api/agendamentos/<id>/aceitar/ ou /recusar/"""

    permission_classes = [IsAuthenticated, EhProfissional]
    acao = 'aceitar'

    def patch(self, request, pk):
        with transaction.atomic():
            agendamentos = Agendamento.objects.select_for_update().filter(
                profissional__usuario=request.user
            )
            agendamento = get_object_or_404(agendamentos, pk=pk)

            if agendamento.status != 'pendente':
                return Response(
                    {'detail': 'Este agendamento já foi respondido.'},
                    status=status.HTTP_409_CONFLICT,
                )
            getattr(agendamento, self.acao)()

        return Response(AgendamentoSerializer(agendamento, context={'request': request}).data)


class AceitarAgendamentoView(ResponderAgendamentoView):
    acao = 'aceitar'


class RecusarAgendamentoView(ResponderAgendamentoView):
    acao = 'recusar'


class CancelarAgendamentoView(APIView):
    """PATCH /api/agendamentos/<id>/cancelar/ -> o paciente cancela um agendamento pendente."""

    permission_classes = [IsAuthenticated, EhPaciente]

    def patch(self, request, pk):
        agendamento = get_object_or_404(Agendamento, pk=pk, paciente=request.user)
        if agendamento.status not in ('pendente', 'aceito'):
            return Response(
                {'detail': 'Este agendamento não pode mais ser cancelado.'},
                status=status.HTTP_409_CONFLICT,
            )
        agendamento.cancelar()
        return Response(AgendamentoSerializer(agendamento, context={'request': request}).data)
