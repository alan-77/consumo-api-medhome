from django.urls import path

from .views import ProfissionalViewSet

urlpatterns = [
    path('profissionais/', ProfissionalViewSet.as_view({'get': 'list'}), name='lista-profissionais'),
    path('profissionais/<int:pk>/', ProfissionalViewSet.as_view({'get': 'retrieve'}), name='detalhe-profissional'),
    path(
        'profissionais/<int:pk>/horarios/',
        ProfissionalViewSet.as_view({'get': 'horarios'}),
        name='horarios-profissional',
    ),
]
