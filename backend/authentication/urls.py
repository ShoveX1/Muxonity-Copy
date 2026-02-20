from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import MyTokenObtainPairView, RegisterView, InactiveUserListView, ActivateUserView

urlpatterns = [
    #--- Vista para obtener el token ---
    path('token/', MyTokenObtainPairView.as_view(), name='token_obtain_pair'),
    #--- Vista para refrescar el token ---
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    #--- Vista para registrar un usuario ---
    path('register/', RegisterView.as_view(), name='register_user'),
    #--- Vista para listar usuarios inactivos ---
    path('users/inactive/', InactiveUserListView.as_view(), name='inactive_users'),
    #--- Vista para activar un usuario ---
    path('users/activate/<int:pk>/', ActivateUserView.as_view(), name='activate_user'),
]