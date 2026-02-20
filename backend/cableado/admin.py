from django.contrib import admin
from .models import TipoCable, InstalacionCableHabitacion, BloqueoCableHabitacion, CableSeguridad, CableWifi
# Register your models here.


@admin.register(TipoCable)
class TipoCableAdmin(admin.ModelAdmin):
    list_display = ('nombre', 'descripcion')


@admin.register(InstalacionCableHabitacion)
class InstalacionCableHabitacionAdmin(admin.ModelAdmin):
    list_display = ('habitacion', 'tipo_cable', 'instalacion', 'fecha_instalacion')
    list_filter = ('instalacion','tipo_cable', 'habitacion__piso')
    list_editable = ('instalacion',)


@admin.register(BloqueoCableHabitacion)
class BloqueoCableAdmin(admin.ModelAdmin):
    list_display = ('nombre', 'habitacion', 'observaciones')
    list_filter = ('nombre', 'habitacion__piso')
    search_fields = ('nombre', 'habitacion__numero')

@admin.register(CableSeguridad)
class CableSeguridadAdmin(admin.ModelAdmin):
    list_display = ('numero_cable', 'pasillo', 'tipo_cable')
    list_filter = ('tipo_cable', 'pasillo__piso')
    search_fields = ('numero_cable', 'pasillo__orientacion')

@admin.register(CableWifi)
class CableWifiAdmin(admin.ModelAdmin):
    list_display = ('numero_cable', 'pasillo', 'tipo_cable')
    list_filter = ('tipo_cable', 'pasillo__piso')
    search_fields = ('numero_cable', 'pasillo__orientacion')
