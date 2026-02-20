from django.contrib import admin
from .models import PerifericoSeguridad, PerifericoWifi


@admin.register(PerifericoSeguridad)
class PerifericoSeguridadAdmin(admin.ModelAdmin):
    list_display = ('nombre', 'cable', 'instalacion', 'fecha_instalacion')
    list_filter = ('instalacion', 'cable__pasillo__piso')
    list_editable = ('instalacion',)
    search_fields = ('nombre', 'descripcion', 'cable__numero_cable')
    raw_id_fields = ('cable',)


@admin.register(PerifericoWifi)
class PerifericoWifiAdmin(admin.ModelAdmin):
    list_display = ('nombre', 'cable', 'instalacion', 'fecha_instalacion')
    list_filter = ('instalacion', 'cable__pasillo__piso')
    list_editable = ('instalacion',)
    search_fields = ('nombre', 'descripcion', 'cable__numero_cable')
    raw_id_fields = ('cable',)
