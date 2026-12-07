from django.urls import path

from .views import (
    AceitarAgendamentoView,
    AgendamentoListaCriarView,
    CancelarAgendamentoView,
    RecusarAgendamentoView,
)

urlpatterns = [
    path('agendamentos/', AgendamentoListaCriarView.as_view(), name='agendamentos'),
    path('agendamentos/<int:pk>/aceitar/', AceitarAgendamentoView.as_view(), name='agendamento-aceitar'),
    path('agendamentos/<int:pk>/recusar/', RecusarAgendamentoView.as_view(), name='agendamento-recusar'),
    path('agendamentos/<int:pk>/cancelar/', CancelarAgendamentoView.as_view(), name='agendamento-cancelar'),
]
