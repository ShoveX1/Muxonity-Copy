from django.db import models

# Create your models here.

class Habitacion(models.Model):
    numero = models.CharField(max_length=10, unique=True, verbose_name="Número de habitación")
    orientacion = models.CharField(max_length=100, default="este", verbose_name="Orientación de la habitación")
    piso = models.IntegerField(default=1, verbose_name="Piso")

    class Meta:
        verbose_name = "Habitación"
        verbose_name_plural = "Habitaciones"
        ordering = ['piso', 'numero'] # Ordenar por piso y número de habitación

    def __str__(self):
        return f"Habitación {self.numero} - Piso {self.piso}"


class Pasillo(models.Model):
    orientacion = models.CharField(max_length=100, verbose_name="Orientación del pasillo")
    piso = models.IntegerField(default=1, verbose_name="Piso")

    class Meta:
        verbose_name = "Pasillo"
        verbose_name_plural = "Pasillos"
        ordering = ['piso', 'orientacion'] # Ordenar por piso y orientación del pasillo

    def __str__(self):
        return f"Pasillo {self.orientacion} - Piso {self.piso}"