from rest_framework import serializers
from .models import InstalacionCableHabitacion, BloqueoCableHabitacion, CableSeguridad, CableWifi
from areas.models import Habitacion, Pasillo


#serializador de los bloqueos de cable
class BloqueoCableSerializer(serializers.ModelSerializer):
    class Meta:
        model = BloqueoCableHabitacion
        fields = ['id', 'nombre', 'observaciones']


class BloqueoCableCreateSerializer(serializers.ModelSerializer):
    """
    Crear o actualizar un bloqueo para una habitación (Upsert).

    - nombre: puede ser 'blocked', 'rework' o null para limpiar.
    - observaciones: texto libre o null.
    - habitacion: se puede indicar por ID o por número (habitacion_numero).
    """

    habitacion_numero = serializers.CharField(write_only=True, required=False)

    class Meta:
        model = BloqueoCableHabitacion
        fields = ['id', 'nombre', 'observaciones', 'habitacion', 'habitacion_numero']
        extra_kwargs = {
            'habitacion': {'required': False, 'allow_null': True},
            'nombre': {'required': False, 'allow_null': True},
        }

    NOMBRES_PERMITIDOS = [
        'blocked',
        'rework',
    ]

    def validate_nombre(self, value):
        if value is not None and value.lower() not in self.NOMBRES_PERMITIDOS:
            raise serializers.ValidationError(
                f"Nombre inválido. Debe ser uno de: {', '.join(self.NOMBRES_PERMITIDOS)} o null."
            )
        return value

    def validate(self, attrs):
        habitacion = attrs.get('habitacion')
        habitacion_numero = attrs.get('habitacion_numero')

        if not habitacion and not habitacion_numero:
            raise serializers.ValidationError(
                {'habitacion': 'Debes enviar habitacion (id) o habitacion_numero.'}
            )
        return attrs

    def create(self, validated_data):
        habitacion_numero = validated_data.pop('habitacion_numero', None)

        if not validated_data.get('habitacion') and habitacion_numero:
            try:
                validated_data['habitacion'] = Habitacion.objects.get(numero=habitacion_numero)
            except Habitacion.DoesNotExist:
                raise serializers.ValidationError({'habitacion_numero': 'Habitación no encontrada.'})

        habitacion = validated_data.get('habitacion')
        nombre = validated_data.get('nombre')
        observaciones = validated_data.get('observaciones')

        # Lógica de Upsert: buscar por habitación
        obj, created = BloqueoCableHabitacion.objects.update_or_create(
            habitacion=habitacion,
            defaults={
                'nombre': nombre,
                'observaciones': observaciones
            }
        )
        return obj

#serializador de los cables
class CableInfoSerializer(serializers.ModelSerializer):
    nombre_cable = serializers.CharField(source='tipo_cable.nombre', read_only=True)
    capa_cable = serializers.CharField(source='tipo_cable.capa', read_only=True)
    orientacion = serializers.CharField(source='habitacion.orientacion', read_only=True)

    class Meta:
        model = InstalacionCableHabitacion  
        fields = ['id', 'nombre_cable', 'instalacion', 'certificacion'
                , 'terminacion', 'inspeccion', 'fecha_instalacion'
                , 'fecha_certificacion', 'fecha_terminacion', 'fecha_inspeccion'
                , 'capa_cable', 'bloqueo', 'observaciones', 'orientacion'
                ]

#serializador de las habitaciones con los cables
class HabitacionesConCablesSerializer(serializers.ModelSerializer):
    cables = serializers.SerializerMethodField()
    bloqueo = serializers.SerializerMethodField()

    class Meta:
        model = Habitacion
        fields = ['id', 'numero', 'piso', 'orientacion', 'cables', 'bloqueo']

    def get_cables(self, obj: Habitacion):
        capa = self.context.get('capa_filter')
        qs = obj.instalaciones_cable.all()
        if capa:
            qs = qs.filter(tipo_cable__capa=capa)
        return CableInfoSerializer(qs, many=True).data

    def get_bloqueo(self, obj: Habitacion):
        if not self.context.get('include_bloqueos', True):
            return []
        return BloqueoCableSerializer(obj.bloqueos_cable.all(), many=True).data


class InstalacionCableUpdateSerializer(serializers.ModelSerializer):
    """
    Serializer para actualizar estados booleanos desde el frontend y devolver
    un payload consistente con el "Cable" que consume el UI.
    """
    nombre_cable = serializers.CharField(source='tipo_cable.nombre', read_only=True)
    capa_cable = serializers.CharField(source='tipo_cable.capa', read_only=True)
    numero_habitacion = serializers.CharField(source='habitacion.numero', read_only=True)
    orientacion = serializers.CharField(source='habitacion.orientacion', read_only=True)
    
    class Meta:
        model = InstalacionCableHabitacion
        fields = [
            'id',
            'nombre_cable',
            'capa_cable',
            'instalacion',
            'fecha_instalacion',
            'certificacion',
            'fecha_certificacion',
            'terminacion',
            'fecha_terminacion',
            'inspeccion',
            'fecha_inspeccion',
            'bloqueo',
            'observaciones',
            'numero_habitacion',
            'orientacion',
        ]
        read_only_fields = [
            'id',
            'nombre_cable',
            'capa_cable',
            'fecha_instalacion',
            'fecha_certificacion',
            'fecha_terminacion',
            'fecha_inspeccion',
            'numero_habitacion',
            'orientacion',
        ]


#serializador de los pasillos con los cables seguridad
class PasillosConCablesSeguridadSerializer(serializers.ModelSerializer):
    cables = CableInfoSerializer(source='instalaciones_cable', many=True, read_only=True)

    class Meta:
        model = Pasillo
        fields = ['id', 'orientacion', 'piso', 'cables']


# Serializadores para CCTV (seguridad) y WIFI basados en pasillo
class CableSeguridadSerializer(serializers.ModelSerializer):
    nombre_cable = serializers.CharField(source='tipo_cable.nombre', read_only=True)
    orientacion = serializers.CharField(source='pasillo.orientacion', read_only=True)

    class Meta:
        model = CableSeguridad
        fields = [
            'id',
            'numero_cable',
            'nombre_cable',
            'instalacion',
            'fecha_instalacion',
            'certificacion',
            'fecha_certificacion',
            'terminacion',
            'fecha_terminacion',
            'inspeccion',
            'fecha_inspeccion',
            'bloqueo',
            'observaciones',
            'orientacion',
        ]


class CableWifiSerializer(serializers.ModelSerializer):
    nombre_cable = serializers.CharField(source='tipo_cable.nombre', read_only=True)
    orientacion = serializers.CharField(source='pasillo.orientacion', read_only=True)

    class Meta:
        model = CableWifi
        fields = [
            'id',
            'numero_cable',
            'nombre_cable',
            'instalacion',
            'fecha_instalacion',
            'certificacion',
            'fecha_certificacion',
            'terminacion',
            'fecha_terminacion',
            'inspeccion',
            'fecha_inspeccion',
            'bloqueo',
            'observaciones',
            'orientacion',
        ]


class PasillosConCablesSeguridadSoloSerializer(serializers.ModelSerializer):
    cables = CableSeguridadSerializer(source='cables_seguridad', many=True, read_only=True)

    class Meta:
        model = Pasillo
        fields = ['id', 'orientacion', 'piso', 'cables']


class PasillosConCablesWifiSerializer(serializers.ModelSerializer):
    cables = CableWifiSerializer(source='cables_wifi', many=True, read_only=True)

    class Meta:
        model = Pasillo
        fields = ['id', 'orientacion', 'piso', 'cables']


# --- Actualización de instalación para CCTV/WIFI (pasillos) ---
class BaseCablePasilloUpdateSerializer(serializers.ModelSerializer):
    nombre_cable = serializers.CharField(source='tipo_cable.nombre', read_only=True)
    orientacion = serializers.CharField(source='pasillo.orientacion', read_only=True)

    class Meta:
        fields = [
            'id',
            'numero_cable',
            'nombre_cable',
            'instalacion',
            'fecha_instalacion',
            'certificacion',
            'fecha_certificacion',
            'terminacion',
            'fecha_terminacion',
            'inspeccion',
            'fecha_inspeccion',
            'bloqueo',
            'observaciones',
            'orientacion',
        ]
        read_only_fields = ['id', 'numero_cable', 'nombre_cable', 'orientacion']


class CableSeguridadUpdateSerializer(BaseCablePasilloUpdateSerializer):
    class Meta(BaseCablePasilloUpdateSerializer.Meta):
        model = CableSeguridad


class CableWifiUpdateSerializer(BaseCablePasilloUpdateSerializer):
    class Meta(BaseCablePasilloUpdateSerializer.Meta):
        model = CableWifi
    