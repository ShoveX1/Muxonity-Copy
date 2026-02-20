from rest_framework import serializers
from django.contrib.auth.models import User #para obtener los datos del usuario
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

# --- Serializer para listar usuarios ---
class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'first_name', 'last_name', 'is_active', 'date_joined')

# --- Seriializer de Registro de Usuario ---
class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ('username', 'password', 'email', 'first_name', 'last_name')

    def create(self, validated_data):
        # create_user se encarga de encriptar la contraseña y crear el usuario
        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data['email'],
            password=validated_data['password'],
            first_name=validated_data['first_name'],
            last_name=validated_data['last_name'],
        )

        # Desactivamos el usuario por defecto
        user.is_active = False
        user.save()
        
        return user

# --- Seriializer para el token ---
class MyTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)

        #Datos personalizados para el token
        token['username'] = user.username
        token['email'] = user.email
        token['is_staff'] = user.is_staff   #configuracion de permisos para el usuario
        token['is_active'] = user.is_active #configuracion de activacion del usuario

        return token
