from django.urls import path, include
from rest_framework.routers import DefaultRouter
#importamos las vistas
from .views import (
    AvanceObraViewSet,
    AvanceObraCCTVViewSet,
    AvanceObraWifiViewSet,
    InstalacionCableUpdateViewSet,
    BloqueoCableViewSet,
    CableSeguridadUpdateViewSet,
    CableWifiUpdateViewSet,
)

#registramos la vista
router = DefaultRouter()

router.register(r'avance-obra', AvanceObraViewSet, basename='avance-obra')
router.register(r'avance-obra-cctv', AvanceObraCCTVViewSet, basename='avance-obra-cctv')
router.register(r'avance-obra-wifi', AvanceObraWifiViewSet, basename='avance-obra-wifi')
router.register(r'avance-obra-update', InstalacionCableUpdateViewSet, basename='avance-obra-update')
router.register(r'bloqueos-cable', BloqueoCableViewSet, basename='bloqueos-cable')
router.register(r'avance-obra-cctv-update', CableSeguridadUpdateViewSet, basename='avance-obra-cctv-update')
router.register(r'avance-obra-wifi-update', CableWifiUpdateViewSet, basename='avance-obra-wifi-update')

urlpatterns = [
    path('', include(router.urls)),
]