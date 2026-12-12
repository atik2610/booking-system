from django.urls import path
from . import views

urlpatterns = [
    path('hello/', views.hello, name='hello'),
    path('auth/register/', views.RegisterView.as_view(), name='register'),
    path('events/', views.EventListCreateView.as_view(), name='event-list-create'),
]
