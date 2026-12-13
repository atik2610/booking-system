
from django.contrib.auth.models import User
from rest_framework import serializers


class RegisterSerializer(serializers.ModelSerializer):

    password = serializers.CharField(
        write_only=True,
        min_length=8,
        trim_whitespace=False
    )

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'password']

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError(
                "A user with this email already exists."
            )

        return value

    def create(self, validated_data):
        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data['email'],
            password=validated_data['password']
        )

        return user


from rest_framework import serializers
from .models import Event


class EventCreateSerializer(serializers.ModelSerializer):
    total_seats = serializers.IntegerField(min_value=1)

    class Meta:
        model = Event
        fields = [
            'id',
            'event_code',
            'name',
            'venue',
            'category',
            'date_time',
            'ticket_price',
            'total_seats',
            'available_seats',
            'created_at',
            'updated_at',
        ]
        read_only_fields = [
            'id',
            'available_seats',
            'created_at',
            'updated_at',
        ]

    def create(self, validated_data):
        validated_data['available_seats'] = validated_data['total_seats']
        return Event.objects.create(**validated_data)


class EventListSerializer(serializers.ModelSerializer):
    class Meta:
        model = Event
        fields = [
            'id',
            'event_code',
            'name',
            'venue',
            'category',
            'date_time',
            'ticket_price',
            'total_seats',
            'available_seats',
            'created_at',
            'updated_at',
        ]


class EventUpdateSerializer(serializers.ModelSerializer):
    total_seats = serializers.IntegerField(min_value=1)

    class Meta:
        model = Event
        fields = [
            'id',
            'event_code',
            'name',
            'venue',
            'category',
            'date_time',
            'ticket_price',
            'total_seats',
            'available_seats',
            'created_at',
            'updated_at'
        ]
        read_only_fields = [
            'id',
            'available_seats',
            'created_at',
            'updated_at'
        ]

    def validate_ticket_price(self, value):
        if value < 0:
            raise serializers.ValidationError(
                "Ticket price cannot be negative."
            )
        return value

    def validate(self, attrs):
        instance = self.instance

        if instance and 'total_seats' in attrs:
            already_booked = (
                instance.total_seats - instance.available_seats
            )

            if attrs['total_seats'] < already_booked:
                raise serializers.ValidationError({
                    'total_seats': (
                        'Total seats cannot be less than '
                        'the number of already booked seats.'
                    )
                })

        return attrs

    def update(self, instance, validated_data):
        new_total_seats = validated_data.get(
            'total_seats',
            instance.total_seats
        )

        already_booked = (
            instance.total_seats - instance.available_seats
        )

        instance.available_seats = new_total_seats - already_booked

        return super().update(instance, validated_data)


class BookingCreateSerializer(serializers.Serializer):
    tickets = serializers.IntegerField(min_value=1)

from rest_framework import serializers
from .models import Booking

class BookingSerializer(serializers.ModelSerializer):
    event_name = serializers.CharField(
        source="event.name",
        read_only=True
    )

    class Meta:
        model = Booking
        fields = [
            "id",
            "event",
            "event_name",
            "tickets",
            "total_price",
            "booking_date",
            "status",
        ]
        read_only_fields = fields

class MyBookingSerializer(serializers.ModelSerializer):
    event_id = serializers.IntegerField(source="event.id", read_only=True)
    event_name = serializers.CharField(source="event.name", read_only=True)
    event_venue = serializers.CharField(source="event.venue", read_only=True)
    event_category = serializers.CharField(source="event.category", read_only=True)
    event_date_time = serializers.DateTimeField(
        source="event.date_time",
        read_only=True
    )

    class Meta:
        model = Booking
        fields = [
            "id",
            "event_id",
            "event_name",
            "event_venue",
            "event_category",
            "event_date_time",
            "tickets",
            "total_price",
            "booking_date",
            "status",
        ]
        read_only_fields = fields