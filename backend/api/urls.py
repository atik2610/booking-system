from django.urls import path
from . import views

urlpatterns = [
    path('hello/', views.hello, name='hello'),
    path('auth/register/', views.RegisterView.as_view(), name='register'),
    path('auth/me/', views.CurrentUserView.as_view(), name='current-user'),
    path('events/', views.EventListCreateView.as_view(), name='event-list-create'),
    path('events/search/', views.EventSearchView.as_view(), name='event-search'),
    path('events/<int:pk>/', views.EventDetailView.as_view(), name='event-detail'),
    path('events/<int:pk>/book/',views.EventBookingView.as_view(),name='event-booking'),
    path('events/<int:pk>/add-seats/',views.EventAddSeatsView.as_view(),name='event-add-seats'),
    path("bookings/me/",views.MyBookingsView.as_view(),name="my-bookings"),
    path("bookings/<int:pk>/cancel/",views.CancelBookingView.as_view(),name="cancel-booking"),
]
