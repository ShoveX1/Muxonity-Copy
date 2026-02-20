from tabnanny import verbose
from django.db import models
from django.utils import timezone
from cableado.models import CableSeguridad, CableWifi

class PerifericoBase(models.Model):
    nombre = models.CharField(max_length=100, unique=True)
    descripcion = models.TextField()

    instalacion = models.BooleanField(default=False, verbose_name="Instalación")
    fecha_instalacion = models.DateField(blank=True, null=True)

    terminacion = models.BooleanField(default=False, verbose_name="Terminación")
    fecha_terminacion = models.DateField(blank=True, null=True)

    certificacion = models.BooleanField(default=False, verbose_name="Certificación")
    fecha_certificacion = models.DateField(blank=True, null=True)

    inspeccion = models.BooleanField(default=False, verbose_name="Inspección")
    fecha_inspeccion = models.DateField(blank=True, null=True)
    
    bloqueo = models.CharField(max_length=100, blank=True, null=True, verbose_name="Bloqueo")
    observaciones = models.TextField(blank=True, null=True, verbose_name="Observaciones de bloqueo")

    class Meta:
        abstract = True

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
    

class PerifericoSeguridad(PerifericoBase):
    cable = models.ForeignKey(CableSeguridad, related_name='perifericos_seguridad', null=True, blank=True, on_delete=models.CASCADE)

    class Meta:
        verbose_name = "Periférico de Seguridad"
        verbose_name_plural = "Periféricos de Seguridad"

class PerifericoWifi(PerifericoBase):
    cable = models.ForeignKey(CableWifi, related_name='perifericos_wifi', null=True, blank=True, on_delete=models.CASCADE)

    class Meta:
        verbose_name = "Periférico de Wi-Fi"
        verbose_name_plural = "Periféricos de Wi-Fi"