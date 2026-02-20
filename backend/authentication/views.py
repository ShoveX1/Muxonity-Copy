from django.contrib.auth.models import User
from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView
from .serializers import MyTokenObtainPairSerializer, RegisterSerializer, UserSerializer


#----Vista para registro de usuario----
class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    permission_classes = (AllowAny,) #permiso para que cualquier usuario pueda registrar un usuario
    serializer_class = RegisterSerializer


#----Vista para listar usuarios inactivos (solo Staff)----
class InactiveUserListView(generics.ListAPIView):
    queryset = User.objects.filter(is_active=False)
    permission_classes = (IsAdminUser,)
    serializer_class = UserSerializer


#----Vista para activar un usuario (solo Staff)----
class ActivateUserView(APIView):
    permission_classes = (IsAdminUser,)

    def post(self, request, pk):
        try:
            user = User.objects.get(pk=pk)
            user.is_active = True
            user.save()
            return Response({'detail': 'User activated successfully'}, status=status.HTTP_200_OK)
        except User.DoesNotExist:
            return Response({'detail': 'User not found'}, status=status.HTTP_404_NOT_FOUND)


class MyTokenObtainPairView(TokenObtainPairView):
    serializer_class = MyTokenObtainPairSerializer

