from django.urls import path
 
from .views import AgendamentoCriarView, AceitarAgendamentoView, RecusarAgendamentoView
 
urlpatterns = [
    path('agendamentos/', AgendamentoCriarView.as_view(), name='agendamento-criar'),
    path('agendamentos/<int:pk>/aceitar/', AceitarAgendamentoView.as_view(), name='agendamento-aceitar'),
    path('agendamentos/<int:pk>/recusar/', RecusarAgendamentoView.as_view(), name='agendamento-recusar'),
]
 