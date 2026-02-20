from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    PerifericoSeguridadViewSet,
    PerifericoWifiViewSet,
)

# Registramos las vistas
router = DefaultRouter()

router.register(r'perifericos-seguridad', PerifericoSeguridadViewSet, basename='perifericos-seguridad')
router.register(r'perifericos-wifi', PerifericoWifiViewSet, basename='perifericos-wifi')

urlpatterns = [
    path('', include(router.urls)),
]
