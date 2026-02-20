from django.utils import timezone
from rest_framework import viewsets, mixins
from rest_framework.permissions import AllowAny
from .models import PerifericoSeguridad, PerifericoWifi
from .serializers import (
    PerifericoSeguridadSerializer,
    PerifericoSeguridadCreateSerializer,
    PerifericoSeguridadUpdateSerializer,
    PerifericoWifiSerializer,
    PerifericoWifiCreateSerializer,
    PerifericoWifiUpdateSerializer,
)


class PerifericoSeguridadViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet,
):
    """
    ViewSet para Perifericos de Seguridad.
    
    GET /api/perifericos-seguridad/ - Lista todos los periféricos
    GET /api/perifericos-seguridad/<id>/ - Obtiene un periférico específico
    POST /api/perifericos-seguridad/ - Crea un nuevo periférico
    PATCH /api/perifericos-seguridad/<id>/ - Actualiza un periférico
    PUT /api/perifericos-seguridad/<id>/ - Actualiza un periférico (completo)
    """
    queryset = PerifericoSeguridad.objects.all().select_related('cable', 'cable__tipo_cable')
    permission_classes = [AllowAny]

    def get_queryset(self):
        queryset = super().get_queryset()
        cable_id = self.request.query_params.get('cable')
        if cable_id:
            queryset = queryset.filter(cable_id=cable_id)
        return queryset

    def get_serializer_class(self):
        if self.action == 'create':
            return PerifericoSeguridadCreateSerializer
        elif self.action in ['update', 'partial_update']:
            return PerifericoSeguridadUpdateSerializer
        return PerifericoSeguridadSerializer

    def perform_update(self, serializer):
        """
        Regla: si instalacion=True y no hay fecha_instalacion -> hoy.
        Si instalacion=False -> fecha_instalacion = NULL.
        """
        instance = serializer.instance
        validated = serializer.validated_data
        updates = {}

        if 'instalacion' in validated:
            nuevo = validated['instalacion']
            if nuevo and not instance.fecha_instalacion:
                updates['fecha_instalacion'] = timezone.localdate()
            if not nuevo:
                updates['fecha_instalacion'] = None

        serializer.save(**updates)


class PerifericoWifiViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet,
):
    """
    ViewSet para Perifericos WIFI.
    
    GET /api/perifericos-wifi/ - Lista todos los periféricos
    GET /api/perifericos-wifi/<id>/ - Obtiene un periférico específico
    POST /api/perifericos-wifi/ - Crea un nuevo periférico
    PATCH /api/perifericos-wifi/<id>/ - Actualiza un periférico
    PUT /api/perifericos-wifi/<id>/ - Actualiza un periférico (completo)
    """
    queryset = PerifericoWifi.objects.all().select_related('cable', 'cable__tipo_cable')
    permission_classes = [AllowAny]

    def get_queryset(self):
        queryset = super().get_queryset()
        cable_id = self.request.query_params.get('cable')
        if cable_id:
            queryset = queryset.filter(cable_id=cable_id)
        return queryset

    def get_serializer_class(self):
        if self.action == 'create':
            return PerifericoWifiCreateSerializer
        elif self.action in ['update', 'partial_update']:
            return PerifericoWifiUpdateSerializer
        return PerifericoWifiSerializer

    def perform_update(self, serializer):
        """
        Regla: si instalacion=True y no hay fecha_instalacion -> hoy.
        Si instalacion=False -> fecha_instalacion = NULL.
        """
        instance = serializer.instance
        validated = serializer.validated_data
        updates = {}

        if 'instalacion' in validated:
            nuevo = validated['instalacion']
            if nuevo and not instance.fecha_instalacion:
                updates['fecha_instalacion'] = timezone.localdate()
            if not nuevo:
                updates['fecha_instalacion'] = None

        serializer.save(**updates)
