from django.contrib import admin
from apps.core.models import SME, Session, QueryLog


@admin.register(SME)
class SMEAdmin(admin.ModelAdmin):
    list_display = ('name', 'id', 'created_at')
    search_fields = ('name',)
    ordering = ('name',)


@admin.register(QueryLog)
class QueryLogAdmin(admin.ModelAdmin):
    list_display = ('short_query', 'intent', 'sme', 'latency_ms', 'confidence', 'created_at')
    list_filter = ('intent', 'sme')
    search_fields = ('user_query', 'agent_response')
    ordering = ('-created_at',)
    readonly_fields = ('id', 'sme', 'user_query', 'intent', 'agent_response',
                       'sql_generated', 'sources', 'confidence', 'latency_ms', 'created_at')

    @admin.display(description='Query')
    def short_query(self, obj):
        return (obj.user_query[:80] + '…') if len(obj.user_query) > 80 else obj.user_query


@admin.register(Session)
class SessionAdmin(admin.ModelAdmin):
    list_display = ('id', 'sme', 'created_at', 'updated_at')
    list_filter = ('sme',)
    ordering = ('-created_at',)
    readonly_fields = ('id', 'sme', 'messages', 'created_at', 'updated_at')
