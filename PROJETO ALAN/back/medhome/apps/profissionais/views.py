from datetime import date, datetime, time

from django.db.models import Prefetch
from django.utils import timezone
from rest_framework.decorators import action
from rest_framework.filters import SearchFilter
from rest_framework.response import Response
from rest_framework.viewsets import ReadOnlyModelViewSet

from .models import Profissional, Servico
from .serializers import ProfissionalSerializer

# Horários de atendimento oferecidos em cada dia útil
HORARIOS_ATENDIMENTO = ['08:00', '09:00', '10:00', '11:00', '14:00', '15:00', '16:00', '17:00']


class ProfissionalViewSet(ReadOnlyModelViewSet):

    serializer_class = ProfissionalSerializer
    filter_backends = [SearchFilter]
    search_fields = ['usuario__nome', 'servicos__nome']

    def get_queryset(self):
        return (
            Profissional.objects.filter(usuario__is_active=True)
            .select_related('usuario')
            .prefetch_related(
                Prefetch(
                    'servicos',
                    queryset=Servico.objects.filter(ativo=True),
                    to_attr='servicos_ativos',
                )
            )
        )

    @action(detail=True, methods=['get'])
    def horarios(self, request, pk=None):
        """GET /api/profissionais/<id>/horarios/?data=AAAA-MM-DD -> horários livres do dia."""
        profissional = self.get_object()
        try:
            dia = date.fromisoformat(request.query_params.get('data', ''))
        except ValueError:
            return Response({'detail': 'Informe a data no formato AAAA-MM-DD.'}, status=400)

        tz = timezone.get_current_timezone()
        ocupados = {
            timezone.localtime(a.data_hora, tz).strftime('%H:%M')
            for a in profissional.agendamentos.filter(
                data_hora__date=dia, status__in=['pendente', 'aceito']
            )
        }
        agora = timezone.localtime()
        livres = []
        for hora in HORARIOS_ATENDIMENTO:
            momento = datetime.combine(dia, time.fromisoformat(hora), tzinfo=tz)
            if hora not in ocupados and momento > agora:
                livres.append(hora)
        return Response(livres)
