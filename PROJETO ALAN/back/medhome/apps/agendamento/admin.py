from django.contrib import admin

from .models import Agendamento, ItemAgendamento


class ItemInline(admin.TabularInline):
    model = ItemAgendamento
    extra = 0


@admin.register(Agendamento)
class AgendamentoAdmin(admin.ModelAdmin):
    list_display = ['__str__', 'status', 'valor_total']
    list_filter = ['status']
    inlines = [ItemInline]
