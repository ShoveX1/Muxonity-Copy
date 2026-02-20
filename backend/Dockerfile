# backend/Dockerfile
FROM python:3.12-slim

# Evita que Python genere archivos .pyc y buffer de salida
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

WORKDIR /backend

# Instalar dependencias
COPY requirements.txt /backend/
RUN pip install --no-cache-dir -r requirements.txt

# Copiar solo el backend (incluye manage.py y paquete backend)
COPY . /backend/

# Exponer el puerto
EXPOSE 8001

# Comando para correr Django (OJO: 0.0.0.0 es vital en Docker)
CMD ["sh", "-c", "python manage.py migrate && python manage.py collectstatic --noinput && gunicorn hotel.wsgi:application --bind 0.0.0.0:8001 --workers 3"]