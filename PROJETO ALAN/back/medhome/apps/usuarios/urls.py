from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
 
from .views import CadastroPacienteView, CadastroProfissionalView, LoginView, EnderecoViewSet
 
urlpatterns = [
    path('auth/login/', LoginView.as_view(), name='login'),
    path('cadastro/paciente/', CadastroPacienteView.as_view(), name='cadastro-paciente'),
    path('cadastro/profissional/', CadastroProfissionalView.as_view(), name='cadastro-profissional'),
    path('enderecos/',EnderecoViewSet.as_view({'get': 'list', 'post': 'create'}),name='enderecos',),
    path('enderecos/<int:pk>/',EnderecoViewSet.as_view({'get': 'retrieve','put': 'update','patch': 'partial_update','delete': 'destroy',}),name='endereco-detalhe',
    ),
]