from django.db.models import ProtectedError
from rest_framework import status
from rest_framework.generics import CreateAPIView
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet
from rest_framework_simplejwt.views import TokenObtainPairView
 
from .models import Endereco
from .serializers import (
    CadastroPacienteSerializer,
    CadastroProfissionalSerializer,
    EnderecoSerializer,
    LoginSerializer,
)
 
 
class LoginView(TokenObtainPairView):
    """
    POST /api/auth/login/
 
    Recebe `email` e `password`.
    Devolve `access`, `refresh` e os dados do `usuario` (inclui o tipo).
    """
 
    serializer_class = LoginSerializer
 
 
class CadastroPacienteView(CreateAPIView):
    """POST /api/cadastro/paciente/ - cria um usuário do tipo paciente."""
 
    serializer_class = CadastroPacienteSerializer
    permission_classes = [AllowAny]
    authentication_classes = []  
 
 
class CadastroProfissionalView(CreateAPIView):
    """POST /api/cadastro/profissional/ - cria o usuário e o perfil de profissional."""
 
    serializer_class = CadastroProfissionalSerializer
    permission_classes = [AllowAny]
    authentication_classes = []
 
 
class EnderecoViewSet(ModelViewSet):
    serializer_class = EnderecoSerializer
    permission_classes = [IsAuthenticated]
 
    def get_queryset(self):
        return Endereco.objects.filter(usuario=self.request.user)
 
    def destroy(self, request, *args, **kwargs):
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            return Response(
                {'detail': 'Este endereço está ligado a agendamentos e não pode ser excluído.'},
                status=status.HTTP_409_CONFLICT,
            )
 