from django.db.models import Prefetch
from rest_framework.filters import SearchFilter
from rest_framework.viewsets import ReadOnlyModelViewSet
 
from .models import Profissional, Servico
from .serializers import ProfissionalSerializer
 
 
class ProfissionalViewSet(ReadOnlyModelViewSet):

    serializer_class = ProfissionalSerializer
    filter_backends = [SearchFilter]
    search_fields = ['usuario__nome', 'profissao', 'descricao', 'servicos__nome']
 
    def get_queryset(self):
        queryset = (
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
 
        return queryset
 