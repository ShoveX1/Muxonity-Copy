from django.utils import timezone
from django.db.models import Prefetch
from rest_framework import mixins, viewsets
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from areas.models import Habitacion, Pasillo
from .models import InstalacionCableHabitacion, BloqueoCableHabitacion, TipoCable, CableSeguridad, CableWifi
from .serializers import (
    HabitacionesConCablesSerializer,
    InstalacionCableUpdateSerializer,
    BloqueoCableCreateSerializer,
    BloqueoCableSerializer,
    PasillosConCablesSeguridadSoloSerializer,
    PasillosConCablesWifiSerializer,
    CableSeguridadUpdateSerializer,
    CableWifiUpdateSerializer,
)

# Create your views here.

class AvanceObraBaseViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Vista especial que devuelve:
    {
        "Piso 1": [ {Habitacion 101...}, {Habitacion 102...} ],
        "Piso 2": [ {Habitacion 201...} ]
    }
    """
    serializer_class = HabitacionesConCablesSerializer
    capa_filter: str | None = None
    include_bloqueos: bool = True

    def get_queryset(self):
        capa = self.capa_filter
        instalaciones_qs = (
            InstalacionCableHabitacion.objects.select_related('tipo_cable')
            .filter(tipo_cable__capa=capa) if capa else InstalacionCableHabitacion.objects.select_related('tipo_cable')
        )
        prefetches = [Prefetch('instalaciones_cable', queryset=instalaciones_qs)]
        if self.include_bloqueos:
            prefetches.append('bloqueos_cable')
        return Habitacion.objects.all().prefetch_related(*prefetches).order_by('piso', 'numero')

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx['capa_filter'] = self.capa_filter
        ctx['include_bloqueos'] = self.include_bloqueos
        return ctx

    def list(self, request, *args, **kwargs):
        """
        Arma la respuesta agrupada por piso. Si el serializer es de habitaciones
        espera la clave 'numero'; si es de pasillos, usa 'orientacion'.
        """
        serializer = self.get_serializer(self.get_queryset(), many=True)
        data = serializer.data

        reporte_por_pisos = {}
        for item in data:
            piso = item.get('piso')
            key_piso = f"Piso {piso}"
            reporte_por_pisos.setdefault(key_piso, [])

            if 'numero' in item:  # Caso habitaciones (UTP)
                reporte_por_pisos[key_piso].append({
                    "id": item.get('id'),
                    "numero": item.get('numero'),
                    "orientacion": item.get('orientacion'),
                    "cables": item.get('cables', []),
                    "bloqueo": item.get('bloqueo', []),
                })
            else:  # Caso pasillos (CCTV/WIFI)
                reporte_por_pisos[key_piso].append({
                    "id": item.get('id'),
                    "orientacion": item.get('orientacion'),
                    "cables": item.get('cables', []),
                })

        return Response(reporte_por_pisos)


class AvanceObraViewSet(AvanceObraBaseViewSet):
    """Avance obra solo capa UTP."""
    capa_filter = TipoCable.CAPA_UTP


class AvanceObraCCTVViewSet(AvanceObraBaseViewSet):
    """
    Avance de obra para capa CCTV (seguridad), basado en pasillos.
    """
    serializer_class = PasillosConCablesSeguridadSoloSerializer
    permission_classes = [AllowAny]
    include_bloqueos = False

    def get_queryset(self):
        cables_qs = CableSeguridad.objects.select_related('tipo_cable').filter(tipo_cable__capa=TipoCable.CAPA_CCTV)
        return (
            Pasillo.objects.all()
            .prefetch_related(Prefetch('cables_seguridad', queryset=cables_qs))
            .order_by('piso', 'orientacion')
        )


class AvanceObraWifiViewSet(AvanceObraBaseViewSet):
    """
    Avance de obra para capa WIFI, basado en pasillos.
    """
    serializer_class = PasillosConCablesWifiSerializer
    permission_classes = [AllowAny]
    include_bloqueos = False

    def get_queryset(self):
        cables_qs = CableWifi.objects.select_related('tipo_cable').filter(tipo_cable__capa=TipoCable.CAPA_WIFI)
        return (
            Pasillo.objects.all()
            .prefetch_related(Prefetch('cables_wifi', queryset=cables_qs))
            .order_by('piso', 'orientacion')
        )


class InstalacionCableUpdateViewSet(
    mixins.RetrieveModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet,
):
    """
    Endpoint para actualizar la instalación de un cable (toggle desde frontend).

    PATCH /api/avance-obra-update/<id>/
    Body: { "instalacion": true | false }
    """
    queryset = InstalacionCableHabitacion.objects.all().select_related('habitacion', 'tipo_cable')
    serializer_class = InstalacionCableUpdateSerializer
    permission_classes = [AllowAny]

    def perform_update(self, serializer):
        """
        Reglas:
        - Si instalacion=True y no hay fecha_instalacion => set hoy
        - Si instalacion=False => limpiar fecha_instalacion (NULL)
        - bloqueo solo puede ser "Blocked", "Rework" o null
        - Si hay bloqueo, el modelo automáticamente limpia todos los campos (aplicar_logica_negocio)
        """
        from rest_framework.exceptions import ValidationError
        
        instance: InstalacionCableHabitacion = serializer.instance
        validated = serializer.validated_data

        updates = {}

        # Validación de bloqueo
        if 'bloqueo' in validated:
            bloqueo_value = validated['bloqueo']
            if bloqueo_value is not None:
                bloqueo_value = bloqueo_value.strip() if isinstance(bloqueo_value, str) else bloqueo_value
                valores_permitidos = ['blocked', 'rework']
                if bloqueo_value not in valores_permitidos:
                    raise ValidationError({
                        'bloqueo': f'Valor inválido. Debe ser uno de: {", ".join(valores_permitidos)} o null.'
                    })
            updates['bloqueo'] = bloqueo_value

        # Observaciones
        if 'observaciones' in validated:
            updates['observaciones'] = validated['observaciones']

        # Instalación
        if 'instalacion' in validated:
            nuevo = validated['instalacion']
            if nuevo and not instance.fecha_instalacion:
                updates['fecha_instalacion'] = timezone.localdate()
            if not nuevo:
                updates['fecha_instalacion'] = None

        # Certificación
        if 'certificacion' in validated:
            nuevo = validated['certificacion']
            if nuevo and not instance.fecha_certificacion:
                updates['fecha_certificacion'] = timezone.localdate()
            if not nuevo:
                updates['fecha_certificacion'] = None

        # Terminación
        if 'terminacion' in validated:
            nuevo = validated['terminacion']
            if nuevo and not instance.fecha_terminacion:
                updates['fecha_terminacion'] = timezone.localdate()
            if not nuevo:
                updates['fecha_terminacion'] = None

        # Inspección (ojo: el model.save() ya fuerza inspeccion=False si no hay certificación o terminación)
        if 'inspeccion' in validated:
            nuevo = validated['inspeccion']
            if nuevo and not instance.fecha_inspeccion:
                updates['fecha_inspeccion'] = timezone.localdate()
            if not nuevo:
                updates['fecha_inspeccion'] = None

        # El modelo aplicará automáticamente la lógica de negocio en save()
        # Si hay bloqueo, limpiará todos los campos automáticamente
        serializer.save(**updates)


class BloqueoCableViewSet(
    mixins.CreateModelMixin,
    mixins.ListModelMixin,
    viewsets.GenericViewSet,
):
    """
    Crear o actualizar bloqueos de habitación (Upsert).
    Si se envía nombre=null, se limpia el bloqueo pero el registro persiste.

    POST /api/bloqueos-cable/
      body: { nombre, observaciones?, habitacion_numero }
    """

    queryset = BloqueoCableHabitacion.objects.all().select_related('habitacion').order_by('-id')
    permission_classes = [AllowAny]

    def get_serializer_class(self):
        if self.action == 'create':
            return BloqueoCableCreateSerializer
        return BloqueoCableSerializer

    def get_queryset(self):
        qs = super().get_queryset()
        habitacion_numero = self.request.query_params.get('habitacion_numero')
        if habitacion_numero:
            qs = qs.filter(habitacion__numero=habitacion_numero)
        return qs


class BaseCablePasilloUpdateViewSet(
    mixins.RetrieveModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet,
):
    permission_classes = [AllowAny]

    def perform_update(self, serializer):
        """
        Reglas:
        - Si instalacion=True y no hay fecha_instalacion -> hoy.
        - Si instalacion=False -> fecha_instalacion = NULL.
        - Similar para certificacion, terminacion, inspeccion.
        - bloqueo solo puede ser "Blocked", "Rework" o null.
        """
        from rest_framework.exceptions import ValidationError
        
        instance = serializer.instance
        validated = serializer.validated_data
        updates = {}

        # Validación de bloqueo
        if 'bloqueo' in validated:
            bloqueo_value = validated['bloqueo']
            if bloqueo_value is not None:
                bloqueo_value = bloqueo_value.strip() if isinstance(bloqueo_value, str) else bloqueo_value
                valores_permitidos = ['blocked', 'rework']
                if bloqueo_value not in valores_permitidos:
                    raise ValidationError({
                        'bloqueo': f'Valor inválido. Debe ser uno de: {", ".join(valores_permitidos)} o null.'
                    })
            updates['bloqueo'] = bloqueo_value

        # Instalación
        if 'instalacion' in validated:
            nuevo = validated['instalacion']
            if nuevo and not instance.fecha_instalacion:
                updates['fecha_instalacion'] = timezone.localdate()
            if not nuevo:
                updates['fecha_instalacion'] = None

        # Certificación
        if 'certificacion' in validated:
            nuevo = validated['certificacion']
            if nuevo and not instance.fecha_certificacion:
                updates['fecha_certificacion'] = timezone.localdate()
            if not nuevo:
                updates['fecha_certificacion'] = None

        # Terminación
        if 'terminacion' in validated:
            nuevo = validated['terminacion']
            if nuevo and not instance.fecha_terminacion:
                updates['fecha_terminacion'] = timezone.localdate()
            if not nuevo:
                updates['fecha_terminacion'] = None

        # Inspección
        if 'inspeccion' in validated:
            nuevo = validated['inspeccion']
            if nuevo and not instance.fecha_inspeccion:
                updates['fecha_inspeccion'] = timezone.localdate()
            if not nuevo:
                updates['fecha_inspeccion'] = None

        serializer.save(**updates)


class CableSeguridadUpdateViewSet(BaseCablePasilloUpdateViewSet):
    queryset = CableSeguridad.objects.select_related('tipo_cable', 'pasillo')
    serializer_class = CableSeguridadUpdateSerializer


class CableWifiUpdateViewSet(BaseCablePasilloUpdateViewSet):
    queryset = CableWifi.objects.select_related('tipo_cable', 'pasillo')
    serializer_class = CableWifiUpdateSerializer