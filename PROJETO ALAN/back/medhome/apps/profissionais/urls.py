from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
 
from .views import ProfissionalViewSet
urlpatterns = [
    path('profissionais/', ProfissionalViewSet.as_view({'get': 'list'}), name='lista-profissionais',),
    path('profissionais/<int:pk>/',ProfissionalViewSet.as_view({'get': 'retrieve'}),name='detalhe-profissional',)
]