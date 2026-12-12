from django.shortcuts import render

# Create your views here.

from django.http import JsonResponse

def hello(request):
    return JsonResponse({
        "message": "Hello from Django!"
    })


from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny

from .serializers import RegisterSerializer


class RegisterView(APIView):

    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)

        if serializer.is_valid():
            user = serializer.save()

            return Response(
                {
                    'message': 'User registered successfully.',
                    'user': {
                        'id': user.id,
                        'username': user.username,
                        'email': user.email
                    }
                },
                status=status.HTTP_201_CREATED
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )
    
from .models import Event
from rest_framework import generics
from rest_framework.permissions import IsAdminUser
from .serializers import EventCreateSerializer

from rest_framework import generics
from rest_framework.permissions import IsAuthenticated, IsAdminUser
from django.utils import timezone
from .models import Event
from .serializers import EventCreateSerializer, EventListSerializer


class EventListCreateView(generics.ListCreateAPIView):
    queryset = Event.objects.all()

    def get_queryset(self):
        return Event.objects.filter(
            date_time__gt=timezone.now()
        ).order_by('date_time')

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return EventCreateSerializer

        return EventListSerializer

    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsAdminUser()]

        return [IsAuthenticated()]
