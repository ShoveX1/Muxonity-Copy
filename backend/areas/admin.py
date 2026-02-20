from django.contrib import admin
from .models import Habitacion

from cableado.models import InstalacionCableHabitacion
# Register your models here.


class InstalacionInline(admin.TabularInline):
    model = InstalacionCableHabitacion
    extra = 1 # cantidad de formularios de instalacion de cable que se mostraran en el admin
    classes = ('collapse',) # para que el formulario de instalacion de cable se muestre en forma de collapsible


@admin.register(Habitacion)
class HabitacionAdmin(admin.ModelAdmin):
    list_display = ('numero', 'progreso_instalacion')
    search_fields = ('numero',)
    # para que se muestre el formulario de instalacion de cable en el admin de la habitacion
    inlines = [InstalacionInline]

    #extra visual para ver el avance desde fuera
    def progreso_instalacion(self, obj):
        #cuenta cuantas instalaciones de cable hay
        total = obj.instalaciones_cable.count()
        #cuenta cuantas instalaciones de cable estan instaladas
        listos = obj.instalaciones_cable.filter(instalacion=True).count()
        return f"{listos}/{total}"