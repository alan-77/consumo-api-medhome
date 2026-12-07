from django.contrib import admin

from .models import Profissional, Servico


class ServicoInline(admin.TabularInline):
    model = Servico
    extra = 0


@admin.register(Profissional)
class ProfissionalAdmin(admin.ModelAdmin):
    list_display = ['__str__', 'disponivel']
    inlines = [ServicoInline]
