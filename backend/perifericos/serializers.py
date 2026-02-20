from rest_framework import serializers
from .models import PerifericoSeguridad, PerifericoWifi
from cableado.models import CableSeguridad, CableWifi


# Serializador básico para PerifericoSeguridad
class PerifericoSeguridadSerializer(serializers.ModelSerializer):
    cable_numero = serializers.CharField(source='cable.numero_cable', read_only=True)
    cable_nombre = serializers.CharField(source='cable.tipo_cable.nombre', read_only=True)

    class Meta:
        model = PerifericoSeguridad
        fields = [
            'id',
            'nombre',
            'descripcion',
            'instalacion',
            'fecha_instalacion',
            'terminacion',
            'fecha_terminacion',
            'certificacion',
            'fecha_certificacion',
            'inspeccion',
            'fecha_inspeccion',
            'cable',
            'cable_numero',
            'cable_nombre',
            'bloqueo',
            'observaciones',
        ]
        read_only_fields = ['id', 'fecha_instalacion', 'fecha_terminacion', 'fecha_certificacion', 'fecha_inspeccion']


# Serializador para crear PerifericoSeguridad
class PerifericoSeguridadCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = PerifericoSeguridad
        fields = [
            'id',
            'nombre',
            'descripcion',
            'instalacion',
            'fecha_instalacion',
            'terminacion',
            'fecha_terminacion',
            'certificacion',
            'fecha_certificacion',
            'inspeccion',
            'fecha_inspeccion',
            'cable',
            'bloqueo',
            'observaciones',
        ]
        extra_kwargs = {
            'cable': {'required': False, 'allow_null': True},
            'fecha_instalacion': {'required': False, 'allow_null': True},
            'fecha_terminacion': {'required': False, 'allow_null': True},
            'fecha_certificacion': {'required': False, 'allow_null': True},
            'fecha_inspeccion': {'required': False, 'allow_null': True},
        }

    def validate_cable(self, value):
        if value and value.tipo_cable.capa != 'CCTV':
            raise serializers.ValidationError(
                "El cable debe ser de tipo CCTV (seguridad)."
            )
        return value


# Serializador para actualizar PerifericoSeguridad
class PerifericoSeguridadUpdateSerializer(serializers.ModelSerializer):
    cable_numero = serializers.CharField(source='cable.numero_cable', read_only=True)
    cable_nombre = serializers.CharField(source='cable.tipo_cable.nombre', read_only=True)

    class Meta:
        model = PerifericoSeguridad
        fields = [
            'id',
            'nombre',
            'descripcion',
            'instalacion',
            'fecha_instalacion',
            'terminacion',
            'fecha_terminacion',
            'certificacion',
            'fecha_certificacion',
            'inspeccion',
            'fecha_inspeccion',
            'cable',
            'cable_numero',
            'cable_nombre',
            'bloqueo',
            'observaciones',
        ]
        read_only_fields = ['id', 'fecha_instalacion', 'fecha_terminacion', 'fecha_certificacion', 'fecha_inspeccion']

    def validate_cable(self, value):
        if value and value.tipo_cable.capa != 'CCTV':
            raise serializers.ValidationError(
                "El cable debe ser de tipo CCTV (seguridad)."
            )
        return value


# Serializador básico para PerifericoWifi
class PerifericoWifiSerializer(serializers.ModelSerializer):
    cable_numero = serializers.CharField(source='cable.numero_cable', read_only=True)
    cable_nombre = serializers.CharField(source='cable.tipo_cable.nombre', read_only=True)

    class Meta:
        model = PerifericoWifi
        fields = [
            'id',
            'nombre',
            'descripcion',
            'instalacion',
            'fecha_instalacion',
            'terminacion',
            'fecha_terminacion',
            'certificacion',
            'fecha_certificacion',
            'inspeccion',
            'fecha_inspeccion',
            'cable',
            'cable_numero',
            'cable_nombre',
            'bloqueo',
            'observaciones',
        ]
        read_only_fields = ['id', 'fecha_instalacion', 'fecha_terminacion', 'fecha_certificacion', 'fecha_inspeccion']


# Serializador para crear PerifericoWifi
class PerifericoWifiCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = PerifericoWifi
        fields = [
            'id',
            'nombre',
            'descripcion',
            'instalacion',
            'fecha_instalacion',
            'terminacion',
            'fecha_terminacion',
            'certificacion',
            'fecha_certificacion',
            'inspeccion',
            'fecha_inspeccion',
            'cable',
            'bloqueo',
            'observaciones',
        ]
        extra_kwargs = {
            'cable': {'required': False, 'allow_null': True},
            'fecha_instalacion': {'required': False, 'allow_null': True},
            'fecha_terminacion': {'required': False, 'allow_null': True},
            'fecha_certificacion': {'required': False, 'allow_null': True},
            'fecha_inspeccion': {'required': False, 'allow_null': True},
        }

    def validate_cable(self, value):
        if value and value.tipo_cable.capa != 'WI-FI':
            raise serializers.ValidationError(
                "El cable debe ser de tipo WI-FI."
            )
        return value


# Serializador para actualizar PerifericoWifi
class PerifericoWifiUpdateSerializer(serializers.ModelSerializer):
    cable_numero = serializers.CharField(source='cable.numero_cable', read_only=True)
    cable_nombre = serializers.CharField(source='cable.tipo_cable.nombre', read_only=True)

    class Meta:
        model = PerifericoWifi
        fields = [
            'id',
            'nombre',
            'descripcion',
            'instalacion',
            'fecha_instalacion',
            'terminacion',
            'fecha_terminacion',
            'certificacion',
            'fecha_certificacion',
            'inspeccion',
            'fecha_inspeccion',
            'cable',
            'cable_numero',
            'cable_nombre',
            'bloqueo',
            'observaciones',
        ]
        read_only_fields = ['id', 'fecha_instalacion', 'fecha_terminacion', 'fecha_certificacion', 'fecha_inspeccion']

    def validate_cable(self, value):
        if value and value.tipo_cable.capa != 'WI-FI':
            raise serializers.ValidationError(
                "El cable debe ser de tipo WI-FI."
            )
        return value
