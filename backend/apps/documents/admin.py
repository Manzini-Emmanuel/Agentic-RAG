from django.contrib import admin
from apps.documents.models import Document


@admin.register(Document)
class DocumentAdmin(admin.ModelAdmin):
    list_display = ('filename', 'doc_type', 'sme', 'num_chunks', 'uploaded_at')
    list_filter = ('doc_type', 'sme')
    search_fields = ('filename',)
    ordering = ('-uploaded_at',)
    readonly_fields = ('id', 'sme', 'filename', 'doc_type', 'vector_ids', 'uploaded_at')

    @admin.display(description='Chunks')
    def num_chunks(self, obj):
        return len(obj.vector_ids) if obj.vector_ids else 0
