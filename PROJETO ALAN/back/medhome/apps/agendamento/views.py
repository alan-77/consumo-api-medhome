from rest_framework import status
from rest_framework.generics import CreateAPIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
 
from apps.core.permissions import EhPaciente
 
from .serializers import AgendamentoCriarSerializer, AgendamentoSerializer
 
 
class AgendamentoCriarView(CreateAPIView):
 
    serializer_class = AgendamentoCriarSerializer
    permission_classes = [IsAuthenticated, EhPaciente]
 
    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        agendamento = serializer.save()
 
        resposta = AgendamentoSerializer(agendamento, context=self.get_serializer_context())
        return Response(resposta.data, status=status.HTTP_201_CREATED)
 
class AceitarAgendamentoView(APIView):
    permission_classes = [IsAuthenticated, EhProfissional]
    acao = 'aceitar'  
 
    def patch(self, request, pk):
        with transaction.atomic():
            agendamentos = Agendamento.objects.select_for_update(of=('self',)).filter(
                profissional__usuario=request.user
            )
            agendamento = get_object_or_404(agendamentos, pk=pk)
 
            if agendamento.status != 'pendente':
                return Response(
                    {'detail': 'Este agendamento já foi respondido.'},
                    status=status.HTTP_409_CONFLICT,
                )
 
            getattr(agendamento, self.acao)()
 
        resposta = AgendamentoSerializer(agendamento, context={'request': request})
        return Response(resposta.data)
    acao = 'aceitar'
 
 
class RecusarAgendamentoView(ResponderAgendamentoView):
    permission_classes = [IsAuthenticated, EhProfissional]
    acao = 'recusar'  
 
    def patch(self, request, pk):
        with transaction.atomic():
            agendamentos = Agendamento.objects.select_for_update(of=('self',)).filter(
                profissional__usuario=request.user
            )
            agendamento = get_object_or_404(agendamentos, pk=pk)
 
            if agendamento.status != 'pendente':
                return Response(
                    {'detail': 'Este agendamento já foi respondido.'},
                    status=status.HTTP_409_CONFLICT,
                )
 
            getattr(agendamento, self.acao)()
 
        resposta = AgendamentoSerializer(agendamento, context={'request': request})
        return Response(resposta.data)