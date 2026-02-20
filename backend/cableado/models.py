from django.db import models
from django.core.exceptions import ValidationError
from areas.models import Habitacion, Pasillo # Asumiendo que Pasillo está en areas
from django.utils import timezone


class TipoCable(models.Model):
    CAPA_UTP = "UTP"
    CAPA_CCTV = "CCTV"
    CAPA_WIFI = "WI-FI"
    CAPA_CHOICES = [
        (CAPA_UTP, "UTP"),
        (CAPA_CCTV, "CCTV"),
        (CAPA_WIFI, "WI-FI"),
    ]

    nombre = models.CharField(max_length=100, verbose_name="Nombre del tipo de cable")
    descripcion = models.TextField(blank=True, null=True, verbose_name="Descripción")
    # "Capa" para el frontend: permite separar visualmente por tipo (UTP/CCTV/WIFI)
    capa = models.CharField(
        max_length=10,
        choices=CAPA_CHOICES,
        default=CAPA_UTP,
        db_index=True,
        verbose_name="Capa del cable",
    )

    def __str__(self):
        return self.nombre


class BloqueoCableHabitacion(models.Model):
    """
    Tabla para definir los bloqueos de cable dinamicamente desde el admin.
    """
    nombre = models.CharField(max_length=100, null=True, blank=True, verbose_name="Nombre del bloqueo de cable")
    observaciones = models.TextField(blank=True, null=True, verbose_name="Observaciones del bloqueo de cable")

    habitacion = models.ForeignKey(
        Habitacion,
        null=True,
        blank=True,
        on_delete=models.CASCADE,
        related_name="bloqueos_cable",
    )
    

    class Meta:
        verbose_name = "Bloqueo de Cable"
        verbose_name_plural = "Bloqueos de Cable"
        constraints = [
            # Unicidad: Solo un registro de bloqueo por habitación
            models.UniqueConstraint(
                fields=["habitacion"],
                name="uniq_habitacion_bloqueo",
                condition=models.Q(habitacion__isnull=False)
            )
        ]

# --- 1. LA PLANTILLA MAESTRA (Abstracta) ---
# Esta tabla NO se crea en la base de datos, solo sirve de molde.
class BaseInstalacion(models.Model):
    tipo_cable = models.ForeignKey(TipoCable, on_delete=models.PROTECT)

    # Todos tus campos de control
    instalacion = models.BooleanField(default=False, verbose_name="Instalación")
    fecha_instalacion = models.DateField(blank=True, null=True)

    certificacion = models.BooleanField(default=False, verbose_name="Certificación")
    fecha_certificacion = models.DateField(blank=True, null=True)

    terminacion = models.BooleanField(default=False, verbose_name="Terminación")
    fecha_terminacion = models.DateField(blank=True, null=True)

    inspeccion = models.BooleanField(default=False, verbose_name="Inspección")
    fecha_inspeccion = models.DateField(blank=True, null=True)

    bloqueo = models.CharField(max_length=100, blank=True, null=True, verbose_name="Bloqueo")
    observaciones = models.TextField(blank=True, null=True, verbose_name="Observaciones de bloqueo")

    class Meta:
        abstract = True # ¡Esto es la clave!

    # Lógica de negocio compartida (DRY - Don't Repeat Yourself)
    def aplicar_logica_negocio(self):
        #0. Bloqueo
        if self.bloqueo is not None:
            self.instalacion = self.certificacion = self.terminacion = self.inspeccion = False
            self.fecha_instalacion = self.fecha_certificacion = self.fecha_terminacion = self.fecha_inspeccion = None
            # Si está bloqueado, no necesitamos calcular el resto de la lógica
            return
            
        # 1. Fechas automáticas para instalación
        hoy = timezone.now().date()
        # Instalación
        if self.instalacion and not self.fecha_instalacion:
            self.fecha_instalacion = hoy
        elif not self.instalacion:
            self.fecha_instalacion = None

        # Terminación
        if self.terminacion and not self.fecha_terminacion:
            self.fecha_terminacion = hoy
        elif not self.terminacion:
            self.fecha_terminacion = None

        # Certificación
        if self.certificacion and not self.fecha_certificacion:
            self.fecha_certificacion = hoy
        elif not self.certificacion:
            self.fecha_certificacion = None

        # Inspección
        if self.inspeccion and not self.fecha_inspeccion:
            self.fecha_inspeccion = hoy
        elif not self.inspeccion:
            self.fecha_inspeccion = None

        # 2. Reset de estados si no hay instalación
        if not self.instalacion:
            self.certificacion = False
            self.fecha_certificacion = None
            self.terminacion = False
            self.fecha_terminacion = None
            self.inspeccion = False
            self.fecha_inspeccion = None

        # 3. La inspección depende de certificación y terminación
        if not self.certificacion or not self.terminacion:
            self.inspeccion = False
            self.fecha_inspeccion = None

    def save(self, *args, **kwargs):
        self.aplicar_logica_negocio()
        super().save(*args, **kwargs)

# --- 2. TUS DOS TABLAS REALES ---

class InstalacionCableHabitacion(BaseInstalacion):
    # Solo agregamos lo específico: La relación con Habitación
    habitacion = models.ForeignKey(Habitacion, on_delete=models.CASCADE, related_name="instalaciones_cable")

    class Meta:
        verbose_name = "Instalación en Habitación"
        verbose_name_plural = "Avance Habitaciones"
        #Se quita la unicidad para que se puedan instalar cables en la misma habitacion con diferentes tipos de cables
        #unique_together = ['habitacion', 'tipo_cable']

    def __str__(self):
        estado = "✅" if self.instalacion else "❌"
        return f"{estado} {self.tipo_cable} en {self.habitacion}"



class CableSeguridad(BaseInstalacion):
    """
    Cables de capa CCTV. Se identifican por un número propio y se asocian
    a una ubicación: Pasillo (sin habitación).
    """
    numero_cable = models.CharField(verbose_name="Identificador de cable", default="CCTV-1")
    pasillo = models.ForeignKey(
        Pasillo,
        on_delete=models.CASCADE,
        related_name="cables_seguridad",
        null=True,
        blank=True,
    )
    
    def clean(self):
        if not self.pasillo:
            raise ValidationError("Debe asociarse a un Pasillo.")
        if self.tipo_cable.capa != TipoCable.CAPA_CCTV:
            raise ValidationError("El tipo de cable para seguridad debe ser de capa CCTV.")

    def save(self, *args, **kwargs):
        self.full_clean() # Ejecuta la validación del clean
        super().save(*args, **kwargs) # Ejecuta el save de BaseInstalacion (con la lógica de estados)

    class Meta:
        verbose_name = "Cable de Seguridad"
        verbose_name_plural = "Cables de Seguridad"


class CableWifi(BaseInstalacion):
    """
    Cables de capa WIFI. Se identifican por un número propio y se asocian
    a una ubicación: Pasillo (sin habitación).
    """
    numero_cable = models.CharField(verbose_name="Identificador de cable", default="WIFI-1")
    pasillo = models.ForeignKey(
        Pasillo,
        on_delete=models.CASCADE,
        related_name="cables_wifi",
        null=True,
        blank=True,
    )
    def clean(self):
        if not self.pasillo:
            raise ValidationError("Debe asociarse a un Pasillo.")
        if self.tipo_cable.capa != TipoCable.CAPA_WIFI:
            raise ValidationError("El tipo de cable para Wi-Fi debe ser de capa WI-FI.")

    def save(self, *args, **kwargs):
        self.full_clean() # Ejecuta la validación del clean
        super().save(*args, **kwargs) # Ejecuta el save de BaseInstalacion (con la lógica de estados)

    class Meta:
        verbose_name = "Cable WIFI"
        verbose_name_plural = "Cables WI-FI"
