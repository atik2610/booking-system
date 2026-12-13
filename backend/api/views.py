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

from decimal import Decimal, InvalidOperation
from django.utils.dateparse import parse_date
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from .serializers import EventListSerializer


class EventSearchView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        events = Event.objects.filter(
            date_time__gt=timezone.now()
        )

        # Search by event name
        name = request.query_params.get('name')
        if name:
            events = events.filter(name__icontains=name.strip())

        # Search by venue
        venue = request.query_params.get('venue')
        if venue:
            events = events.filter(venue__icontains=venue.strip())

        # Filter by category
        category = request.query_params.get('category')
        if category:
            events = events.filter(category__iexact=category.strip())

        # Filter by start date
        start_date = request.query_params.get('start_date')
        if start_date:
            parsed_start_date = parse_date(start_date)

            if parsed_start_date is None:
                return Response(
                    {'start_date': 'Enter a valid date in YYYY-MM-DD format.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            events = events.filter(
                date_time__date__gte=parsed_start_date
            )

        # Filter by end date
        end_date = request.query_params.get('end_date')
        if end_date:
            parsed_end_date = parse_date(end_date)

            if parsed_end_date is None:
                return Response(
                    {'end_date': 'Enter a valid date in YYYY-MM-DD format.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            events = events.filter(
                date_time__date__lte=parsed_end_date
            )

        # Validate date range
        if start_date and end_date:
            if parsed_start_date > parsed_end_date:
                return Response(
                    {'date_range': 'Start date cannot be after end date.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

        # Filter by minimum price
        min_price = request.query_params.get('min_price')
        if min_price:
            try:
                min_price = Decimal(min_price)
                if not min_price.is_finite() or min_price < 0:
                    raise InvalidOperation
            except (InvalidOperation, ValueError):
                return Response(
                    {'min_price': 'Enter a valid non-negative price.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            events = events.filter(ticket_price__gte=min_price)

        # Filter by maximum price
        max_price = request.query_params.get('max_price')
        if max_price:
            try:
                max_price = Decimal(max_price)
                if not max_price.is_finite() or max_price < 0:
                    raise InvalidOperation
            except (InvalidOperation, ValueError):
                return Response(
                    {'max_price': 'Enter a valid non-negative price.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            events = events.filter(ticket_price__lte=max_price)

        # Validate price range
        if min_price is not None and max_price is not None:
            if min_price > max_price:
                return Response(
                    {'price_range': 'Minimum price cannot exceed maximum price.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

        events = events.order_by('date_time')

        serializer = EventListSerializer(events, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

from django.db.models.deletion import ProtectedError
from rest_framework.exceptions import ValidationError
from .serializers import EventUpdateSerializer

class EventDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Event.objects.all()
    permission_classes = [IsAdminUser]

    def get_serializer_class(self):
        return EventUpdateSerializer

    def perform_destroy(self, instance):
        try:
            instance.delete()
        except ProtectedError:
            raise ValidationError({
                "detail": "This event cannot be deleted because it has existing bookings."
            })

from django.db import transaction
from django.shortcuts import get_object_or_404
from .models import Event, Booking
from .serializers import BookingCreateSerializer, BookingSerializer


class EventBookingView(APIView):
    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request, pk):
        # Lock the event row while processing the booking
        event = get_object_or_404(
            Event.objects.select_for_update(),
            pk=pk
        )

        # Validate ticket quantity
        request_serializer = BookingCreateSerializer(data=request.data)
        request_serializer.is_valid(raise_exception=True)

        tickets = request_serializer.validated_data["tickets"]

        # Prevent booking past events
        if event.date_time <= timezone.now():
            raise ValidationError(
                {"detail": "Cannot book tickets for a past event."}
            )

        # Check seat availability
        if tickets > event.available_seats:
            raise ValidationError({
                "detail": (
                    f"Only {event.available_seats} seat(s) are available."
                )
            })

        # Calculate total price
        total_price = event.ticket_price * tickets

        # Create booking
        booking = Booking.objects.create(
            user=request.user,
            event=event,
            tickets=tickets,
            total_price=total_price,
            status="confirmed"
        )

        # Decrease available seats
        event.available_seats -= tickets
        event.save(update_fields=["available_seats", "updated_at"])

        response_serializer = BookingSerializer(booking)

        return Response(
            response_serializer.data,
            status=status.HTTP_201_CREATED
        )

from django.db import transaction
from rest_framework.views import APIView
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework import status
from django.shortcuts import get_object_or_404

from .models import Event

class EventAddSeatsView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request, pk):
        seats = request.data.get("seats")

        # Validate input. bool is a subclass of int in Python,
        # so explicitly reject it.
        if isinstance(seats, bool) or not isinstance(seats, int):
            return Response(
                {"seats": "Seats must be an integer."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if seats <= 0:
            return Response(
                {"seats": "Seats must be greater than zero."},
                status=status.HTTP_400_BAD_REQUEST
            )

        with transaction.atomic():
            event = get_object_or_404(
                Event.objects.select_for_update(),
                pk=pk
            )

            event.total_seats += seats
            event.available_seats += seats

            event.save(
                update_fields=[
                    "total_seats",
                    "available_seats",
                    "updated_at"
                ]
            )

        return Response(
            {
                "message": f"{seats} seats added successfully.",
                "event_id": event.id,
                "total_seats": event.total_seats,
                "available_seats": event.available_seats
            },
            status=status.HTTP_200_OK
        )
from rest_framework.permissions import IsAuthenticated
from rest_framework import generics
from .models import Booking
from .serializers import MyBookingSerializer
class MyBookingsView(generics.ListAPIView):
    serializer_class = MyBookingSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return (
            Booking.objects
            .filter(user=self.request.user)
            .select_related("event")
            .order_by("-booking_date")
        )

class CancelBookingView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        with transaction.atomic():
            booking = get_object_or_404(
                Booking.objects.select_for_update(),
                pk=pk
            )

            # Only the user who created the booking can cancel it.
            if booking.user_id != request.user.id:
                return Response(
                    {"detail": "You are not allowed to cancel this booking."},
                    status=status.HTTP_403_FORBIDDEN
                )

            # Prevent cancelling the same booking twice.
            if booking.status == "cancelled":
                return Response(
                    {"detail": "This booking has already been cancelled."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            event = Event.objects.select_for_update().get(
                pk=booking.event_id
            )

            # Cancellation is allowed only before the event starts.
            if event.date_time <= timezone.now():
                return Response(
                    {"detail": "This booking cannot be cancelled because the event has already started."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Cancel the booking.
            booking.status = "cancelled"
            booking.save(update_fields=["status"])

            # Restore the booked seats.
            event.available_seats += booking.tickets
            event.save(
                update_fields=["available_seats", "updated_at"]
            )

        return Response(
            {
                "message": "Booking cancelled successfully.",
                "booking": {
                    "id": booking.id,
                    "event_id": event.id,
                    "event_name": event.name,
                    "tickets": booking.tickets,
                    "status": booking.status,
                },
                "available_seats": event.available_seats,
            },
            status=status.HTTP_200_OK
        )

from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response


class CurrentUserView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response({
            "id": request.user.id,
            "username": request.user.username,
            "email": request.user.email,
            "is_staff": request.user.is_staff,
        })
