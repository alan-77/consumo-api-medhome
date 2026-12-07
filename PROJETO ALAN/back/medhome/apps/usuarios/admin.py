from django.contrib import admin

from .models import Endereco, Usuario


@admin.register(Usuario)
class UsuarioAdmin(admin.ModelAdmin):
    list_display = ['nome', 'email', 'tipo', 'telefone', 'is_active']
    list_filter = ['tipo', 'is_active']
    search_fields = ['nome', 'email', 'cpf']
    exclude = ['password']


@admin.register(Endereco)
class EnderecoAdmin(admin.ModelAdmin):
    list_display = ['apelido', 'usuario', 'rua', 'numero', 'bairro', 'cidade']
