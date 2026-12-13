
import { useEffect, useState } from "react";
import {
  getUpcomingEvents,
  searchEvents,
  updateEvent,
  deleteEvent,
  bookEvent,
  addSeats,
  getMyBookings,
  cancelBooking,
} from "../services/eventService";

function EventDashboard({
  onLogout,
  onCreateEvent,
  isAdmin = false,
}) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [filters, setFilters] = useState({
    name: "",
    venue: "",
    category: "",
    start_date: "",
    end_date: "",
    min_price: "",
    max_price: "",
  });

  // Edit event states
  const [editingEvent, setEditingEvent] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState("");

  // Delete event states
  const [deletingEventId, setDeletingEventId] = useState(null);
  const [deleteError, setDeleteError] = useState("");

  // Booking states
  const [bookingQuantities, setBookingQuantities] = useState({});
  const [bookingLoadingEventId, setBookingLoadingEventId] = useState(null);
  const [bookingFeedback, setBookingFeedback] = useState({});

  // Add seats states (admin only)
  const [seatAdditions, setSeatAdditions] = useState({});
  const [addingSeatsEventId, setAddingSeatsEventId] = useState(null);
  const [seatAdditionFeedback, setSeatAdditionFeedback] = useState({});

  // My bookings states
  const [showMyBookings, setShowMyBookings] = useState(false);
  const [myBookings, setMyBookings] = useState([]);
  const [myBookingsLoading, setMyBookingsLoading] = useState(false);
  const [myBookingsError, setMyBookingsError] = useState("");
  const [cancellingBookingId, setCancellingBookingId] = useState(null);
  const [cancellationFeedback, setCancellationFeedback] = useState({});

  // Fetch upcoming events
  const fetchEvents = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getUpcomingEvents();
      setEvents(data);
    } catch (err) {
      if (err.status === 401) {
        setError("Your session has expired. Please log in again.");
      } else {
        setError("Unable to load events. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  // Handle search filter changes
  const handleFilterChange = (e) => {
    const { name, value } = e.target;

    setFilters((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Search events
  const handleSearch = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);
      setError("");
      setDeleteError("");

      const data = await searchEvents(filters);
      setEvents(data);
    } catch (err) {
      if (err.status === 401) {
        setError("Your session has expired. Please log in again.");
      } else if (err.status === 400) {
        const messages = Object.entries(err.data || {})
          .map(([field, value]) => {
            return `${field}: ${
              Array.isArray(value) ? value.join(", ") : value
            }`;
          })
          .join(" | ");

        setError(messages || "Invalid search filters. Please check your inputs.");
      } else {
        setError("Unable to search events. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  // Reset search filters
  const handleReset = async () => {
    setFilters({
      name: "",
      venue: "",
      category: "",
      start_date: "",
      end_date: "",
      min_price: "",
      max_price: "",
    });

    await fetchEvents();
  };

  // Open edit form
  const handleEditClick = (event) => {
    const date = new Date(event.date_time);

    const localDateTime = new Date(
      date.getTime() - date.getTimezoneOffset() * 60000
    )
      .toISOString()
      .slice(0, 16);

    setEditingEvent(event);
    setEditError("");

    setEditForm({
      event_code: event.event_code,
      name: event.name,
      venue: event.venue,
      category: event.category,
      date_time: localDateTime,
      ticket_price: event.ticket_price,
      total_seats: event.total_seats,
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // Handle edit form changes
  const handleEditChange = (e) => {
    const { name, value } = e.target;

    setEditForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Update event
  const handleUpdateEvent = async (e) => {
    e.preventDefault();

    try {
      setEditLoading(true);
      setEditError("");

      const updatedData = {
        ...editForm,
        date_time: new Date(editForm.date_time).toISOString(),
        ticket_price: Number(editForm.ticket_price),
        total_seats: Number(editForm.total_seats),
      };

      const updatedEvent = await updateEvent(
        editingEvent.id,
        updatedData
      );

      setEvents((prev) =>
        prev.map((event) =>
          event.id === updatedEvent.id ? updatedEvent : event
        )
      );

      setEditingEvent(null);
      setEditForm({});
    } catch (err) {
      if (err.status === 401) {
        setEditError("Your session has expired. Please log in again.");
      } else if (err.status === 403) {
        setEditError("You are not authorized to update events.");
      } else if (err.status === 400) {
        const errors = err.data || {};

        const messages = Object.entries(errors)
          .map(([field, value]) => {
            const message = Array.isArray(value)
              ? value.join(", ")
              : value;

            return `${field}: ${message}`;
          })
          .join(" | ");

        setEditError(messages || "Invalid event details.");
      } else {
        setEditError("Unable to update event. Please try again.");
      }
    } finally {
      setEditLoading(false);
    }
  };

  // Cancel editing
  const handleCancelEdit = () => {
    setEditingEvent(null);
    setEditForm({});
    setEditError("");
  };

  // Delete event
  const handleDeleteEvent = async (event) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${event.name}"?`
    );

    if (!confirmed) {
      return;
    }

    try {
      setDeletingEventId(event.id);
      setDeleteError("");

      await deleteEvent(event.id);

      setEvents((prev) =>
        prev.filter((item) => item.id !== event.id)
      );

      if (editingEvent?.id === event.id) {
        handleCancelEdit();
      }
    } catch (err) {
      if (err.status === 401) {
        setDeleteError("Your session has expired. Please log in again.");
      } else if (err.status === 403) {
        setDeleteError("You are not authorized to delete events.");
      } else if (err.status === 404) {
        setDeleteError("Event not found. It may already have been deleted.");
      } else if (err.status === 400) {
        setDeleteError(
          err.data?.detail ||
          "This event cannot be deleted because it has existing bookings."
        );
      } else {
        setDeleteError("Unable to delete event. Please try again.");
      }
    } finally {
      setDeletingEventId(null);
    }
  };

  // Handle booking quantity changes
  const handleBookingQuantityChange = (eventId, value) => {
    setBookingQuantities((prev) => ({
      ...prev,
      [eventId]: value,
    }));

    setBookingFeedback((prev) => ({
      ...prev,
      [eventId]: "",
    }));
  };

  // Book tickets
  const handleBookEvent = async (event) => {
    const quantity = bookingQuantities[event.id] ?? "1";
    const tickets = Number(quantity);

    if (
      quantity === "" ||
      !Number.isInteger(tickets) ||
      tickets < 1
    ) {
      setBookingFeedback((prev) => ({
        ...prev,
        [event.id]: {
          type: "error",
          message: "Please enter a valid ticket quantity.",
        },
      }));
      return;
    }

    if (tickets > event.available_seats) {
      setBookingFeedback((prev) => ({
        ...prev,
        [event.id]: {
          type: "error",
          message: `Only ${event.available_seats} tickets are available.`,
        },
      }));
      return;
    }

    try {
      setBookingLoadingEventId(event.id);

      setBookingFeedback((prev) => ({
        ...prev,
        [event.id]: null,
      }));

      const response = await bookEvent(event.id, tickets);

      // Backend returns the booking object directly.
      // Calculate remaining seats locally.
      setEvents((prev) =>
        prev.map((item) =>
          item.id === event.id
            ? {
                ...item,
                available_seats: item.available_seats - tickets,
              }
            : item
        )
      );

      // Reset quantity
      setBookingQuantities((prev) => ({
        ...prev,
        [event.id]: "1",
      }));
      // Refresh My Bookings if the section is open
      if (showMyBookings) {
        await fetchMyBookings();
      }
      // Show booking confirmation
      setBookingFeedback((prev) => ({
        ...prev,
        [event.id]: {
          type: "success",
          message: `Successfully booked ${response.tickets} ticket(s)! Total: ₹${Number(
            response.total_price
          ).toLocaleString("en-IN")}`,
        },
      }));
    } catch (err) {
      let message = "Unable to book tickets. Please try again.";

      if (err.status === 401) {
        message = "Your session has expired. Please log in again.";
      } else if (err.status === 400) {
        message =
          err.data?.detail ||
          err.data?.tickets ||
          "Invalid booking request.";
      } else if (err.status === 404) {
        message = "Event not found.";
      }

      setBookingFeedback((prev) => ({
        ...prev,
        [event.id]: {
          type: "error",
          message,
        },
      }));

      // Refresh event availability in case another user
      // booked tickets at the same time.
      if (err.status === 400) {
        try {
          const latestEvents = await getUpcomingEvents();

          setEvents((prev) =>
            prev.map((item) => {
              const latest = latestEvents.find(
                (latestEvent) => latestEvent.id === item.id
              );

              return latest
                ? { ...item, available_seats: latest.available_seats }
                : item;
            })
          );
        } catch {
          // Keep the original booking error visible.
        }
      }
    } finally {
      setBookingLoadingEventId(null);
    }
  };

  // Handle add-seats input changes
  const handleSeatAdditionChange = (eventId, value) => {
    setSeatAdditions((prev) => ({
      ...prev,
      [eventId]: value,
    }));

    setSeatAdditionFeedback((prev) => ({
      ...prev,
      [eventId]: null,
    }));
  };

  // Add seats to an event (admin only)
  const handleAddSeats = async (eventId) => {
    const quantity = seatAdditions[eventId] ?? "";
    const seats = Number(quantity);

    if (
      quantity === "" ||
      !Number.isInteger(seats) ||
      seats <= 0
    ) {
      setSeatAdditionFeedback((prev) => ({
        ...prev,
        [eventId]: {
          type: "error",
          message: "Enter a valid positive whole number of seats.",
        },
      }));
      return;
    }

    try {
      setAddingSeatsEventId(eventId);
      setSeatAdditionFeedback((prev) => ({
        ...prev,
        [eventId]: null,
      }));

      const response = await addSeats(eventId, seats);

      setEvents((prev) =>
        prev.map((event) =>
          event.id === eventId
            ? {
                ...event,
                total_seats: response.total_seats,
                available_seats: response.available_seats,
              }
            : event
        )
      );

      setSeatAdditions((prev) => ({
        ...prev,
        [eventId]: "",
      }));

      setSeatAdditionFeedback((prev) => ({
        ...prev,
        [eventId]: {
          type: "success",
          message: response.message || `${seats} seats added successfully.`,
        },
      }));
    } catch (err) {
      let message = "Unable to add seats. Please try again.";

      if (err.status === 401) {
        message = "Your session has expired. Please log in again.";
      } else if (err.status === 403) {
        message = "Only administrators can add seats.";
      } else if (err.status === 404) {
        message = "Event not found.";
      } else if (err.data?.seats) {
        message = Array.isArray(err.data.seats)
          ? err.data.seats.join(", ")
          : err.data.seats;
      } else if (err.data?.detail) {
        message = err.data.detail;
      }

      setSeatAdditionFeedback((prev) => ({
        ...prev,
        [eventId]: {
          type: "error",
          message,
        },
      }));
    } finally {
      setAddingSeatsEventId(null);
    }
  };

  // Fetch bookings belonging to the logged-in user
  const fetchMyBookings = async () => {
    try {
      setMyBookingsLoading(true);
      setMyBookingsError("");
      const data = await getMyBookings();
      setMyBookings(data);
    } catch (err) {
      if (err.status === 401) {
        setMyBookingsError("Your session has expired. Please log in again.");
      } else {
        setMyBookingsError("Unable to load your bookings. Please try again.");
      }
    } finally {
      setMyBookingsLoading(false);
    }
  };

  const handleShowMyBookings = () => {
    const shouldOpen = !showMyBookings;
    setShowMyBookings(shouldOpen);

    if (shouldOpen) {
      fetchMyBookings();
    }
  };

  // Cancel a booking belonging to the logged-in user
  const handleCancelBooking = async (booking) => {
    const confirmed = window.confirm(
      `Are you sure you want to cancel your booking for "${booking.event_name}"?`
    );

    if (!confirmed) {
      return;
    }

    try {
      setCancellingBookingId(booking.id);
      setCancellationFeedback((prev) => ({
        ...prev,
        [booking.id]: null,
      }));

      const response = await cancelBooking(booking.id);

      // Keep the booking in history, but update its status.
      setMyBookings((prev) =>
        prev.map((item) =>
          item.id === booking.id
            ? { ...item, status: response.booking?.status || "cancelled" }
            : item
        )
      );

      // The cancellation restores these tickets to the event.
      const eventId = response.booking?.event_id ?? booking.event_id;
      if (eventId != null && response.available_seats != null) {
        setEvents((prev) =>
          prev.map((event) =>
            event.id === eventId
              ? { ...event, available_seats: response.available_seats }
              : event
          )
        );
      }

      setCancellationFeedback((prev) => ({
        ...prev,
        [booking.id]: {
          type: "success",
          message: response.message || "Booking cancelled successfully.",
        },
      }));
    } catch (err) {
      let message = "Unable to cancel booking. Please try again.";

      if (err.status === 400) {
        message =
          err.data?.detail ||
          "This booking cannot be cancelled.";
      } else if (err.status === 401) {
        message = "Your session has expired. Please log in again.";
      } else if (err.status === 403) {
        message = "You are not allowed to cancel this booking.";
      } else if (err.status === 404) {
        message = "Booking not found.";
      }

      setCancellationFeedback((prev) => ({
        ...prev,
        [booking.id]: {
          type: "error",
          message,
        },
      }));

      // Reload bookings to reflect the latest server-side status.
      if (err.status === 400) {
        await fetchMyBookings();
      }
    } finally {
      setCancellingBookingId(null);
    }
  };

  // Format event date
  const formatDate = (dateTime) => {
    return new Date(dateTime).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  return (
    <div className="dashboard-page">
      <header className="dashboard-header">
        <div>
          <h1>Event Booking</h1>
          <p>Discover upcoming events</p>
        </div>

        <div className="dashboard-actions">
          <button
            type="button"
            className="my-bookings-nav-button"
            onClick={handleShowMyBookings}
          >
            {showMyBookings ? "Hide My Bookings" : "My Bookings"}
          </button>

          {onCreateEvent && (
            <button
              className="create-event-nav-button"
              onClick={onCreateEvent}
            >
              + Create Event
            </button>
          )}

          <button
            className="dashboard-logout-button"
            onClick={onLogout}
          >
            Logout
          </button>
        </div>
      </header>

      <main className="dashboard-content">
        <div className="dashboard-title">
          <h2>Upcoming Events</h2>
          <p>Explore events and find something interesting.</p>
        </div>

        {/* My Bookings */}
        {showMyBookings && (
          <section className="my-bookings-section">
            <h2>My Bookings</h2>

            {myBookingsLoading && (
              <p className="dashboard-message">Loading your bookings...</p>
            )}

            {myBookingsError && (
              <div className="dashboard-error">
                {myBookingsError}
                <button type="button" onClick={fetchMyBookings}>
                  Retry
                </button>
              </div>
            )}

            {!myBookingsLoading && !myBookingsError && myBookings.length === 0 && (
              <p className="dashboard-message">You haven't booked any events yet.</p>
            )}

            {!myBookingsLoading && !myBookingsError && myBookings.length > 0 && (
              <div className="my-bookings-list">
                {myBookings.map((booking) => (
                  <article className="my-booking-card" key={booking.id}>
                    <div className="my-booking-heading">
                      <h3>{booking.event_name}</h3>
                      <span className={`booking-status ${booking.status}`}>
                        {booking.status}
                      </span>
                    </div>

                    <p><strong>Venue:</strong> {booking.event_venue}</p>
                    <p><strong>Category:</strong> {booking.event_category}</p>
                    <p><strong>Event date:</strong> {formatDate(booking.event_date_time)}</p>
                    <p><strong>Tickets:</strong> {booking.tickets}</p>
                    <p>
                      <strong>Total price:</strong> ₹
                      {Number(booking.total_price).toLocaleString("en-IN")}
                    </p>
                    <p><strong>Booking date:</strong> {formatDate(booking.booking_date)}</p>

                    {booking.status === "confirmed" && (
                      <button
                        type="button"
                        className="cancel-booking-button"
                        onClick={() => handleCancelBooking(booking)}
                        disabled={
                          cancellingBookingId === booking.id ||
                          new Date(booking.event_date_time).getTime() <= Date.now()
                        }
                      >
                        {cancellingBookingId === booking.id
                          ? "Cancelling..."
                          : new Date(booking.event_date_time).getTime() <= Date.now()
                            ? "Cancellation Closed"
                            : "Cancel Booking"}
                      </button>
                    )}

                    {cancellationFeedback[booking.id] && (
                      <p
                        className={`cancellation-feedback ${cancellationFeedback[booking.id].type}`}
                      >
                        {cancellationFeedback[booking.id].message}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Edit Event Form */}
        {isAdmin && editingEvent && (
          <section className="edit-event-section">
            <h2>Edit Event</h2>

            {editError && (
              <p className="event-error">{editError}</p>
            )}

            <form onSubmit={handleUpdateEvent}>
              <div className="edit-event-grid">
                <div>
                  <label>Event Code</label>
                  <input
                    type="text"
                    name="event_code"
                    value={editForm.event_code}
                    onChange={handleEditChange}
                    required
                  />
                </div>

                <div>
                  <label>Event Name</label>
                  <input
                    type="text"
                    name="name"
                    value={editForm.name}
                    onChange={handleEditChange}
                    required
                  />
                </div>

                <div>
                  <label>Venue</label>
                  <input
                    type="text"
                    name="venue"
                    value={editForm.venue}
                    onChange={handleEditChange}
                    required
                  />
                </div>

                <div>
                  <label>Category</label>
                  <select
                    name="category"
                    value={editForm.category}
                    onChange={handleEditChange}
                    required
                  >
                    <option value="concert">Concert</option>
                    <option value="conference">Conference</option>
                    <option value="sports">Sports</option>
                    <option value="theatre">Theatre</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label>Date and Time</label>
                  <input
                    type="datetime-local"
                    name="date_time"
                    value={editForm.date_time}
                    onChange={handleEditChange}
                    required
                  />
                </div>

                <div>
                  <label>Ticket Price</label>
                  <input
                    type="number"
                    name="ticket_price"
                    min="0"
                    step="0.01"
                    value={editForm.ticket_price}
                    onChange={handleEditChange}
                    required
                  />
                </div>

                <div>
                  <label>Total Seats</label>
                  <input
                    type="number"
                    name="total_seats"
                    min="1"
                    value={editForm.total_seats}
                    onChange={handleEditChange}
                    required
                  />
                </div>
              </div>

              <div className="edit-event-actions">
                <button
                  type="submit"
                  className="search-button"
                  disabled={editLoading}
                >
                  {editLoading ? "Updating..." : "Save Changes"}
                </button>

                <button
                  type="button"
                  className="reset-button"
                  onClick={handleCancelEdit}
                  disabled={editLoading}
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Event Search */}
        <section className="search-section">
          <h2>Search Events</h2>

          <form onSubmit={handleSearch}>
            <div className="search-grid">
              <input
                type="text"
                name="name"
                placeholder="Search by event name"
                value={filters.name}
                onChange={handleFilterChange}
              />

              <input
                type="text"
                name="venue"
                placeholder="Search by venue"
                value={filters.venue}
                onChange={handleFilterChange}
              />

              <select
                name="category"
                value={filters.category}
                onChange={handleFilterChange}
              >
                <option value="">All Categories</option>
                <option value="concert">Concert</option>
                <option value="conference">Conference</option>
                <option value="sports">Sports</option>
                <option value="theatre">Theatre</option>
                <option value="other">Other</option>
              </select>

              <div>
                <label htmlFor="start_date">Start Date</label>
                <input
                  id="start_date"
                  type="date"
                  name="start_date"
                  value={filters.start_date}
                  onChange={handleFilterChange}
                />
              </div>

              <div>
                <label htmlFor="end_date">End Date</label>
                <input
                  id="end_date"
                  type="date"
                  name="end_date"
                  value={filters.end_date}
                  onChange={handleFilterChange}
                />
              </div>

              <input
                type="number"
                name="min_price"
                placeholder="Minimum price"
                min="0"
                step="0.01"
                value={filters.min_price}
                onChange={handleFilterChange}
              />

              <input
                type="number"
                name="max_price"
                placeholder="Maximum price"
                min="0"
                step="0.01"
                value={filters.max_price}
                onChange={handleFilterChange}
              />
            </div>

            <div className="search-actions">
              <button
                type="submit"
                className="search-button"
                disabled={loading}
              >
                Search Events
              </button>

              <button
                type="button"
                className="reset-button"
                onClick={handleReset}
                disabled={loading}
              >
                Reset Filters
              </button>
            </div>
          </form>
        </section>

        {/* Event Results */}
        {loading && (
          <p className="dashboard-message">Loading events...</p>
        )}

        {error && (
          <div className="dashboard-error">
            {error}
            <button onClick={fetchEvents}>Retry</button>
          </div>
        )}

        {deleteError && (
          <p className="event-error">{deleteError}</p>
        )}

        {!loading && !error && events.length === 0 && (
          <p className="dashboard-message">
            No events found. Try changing your search filters.
          </p>
        )}

        {!loading && !error && events.length > 0 && (
          <>
            <p className="dashboard-message">
              {events.length} event(s) found
            </p>

            <div className="event-grid">
              {events.map((event) => (
                <div className="event-card-item" key={event.id}>
                  <div className="event-card-category">
                    {event.category}
                  </div>

                  <h3>{event.name}</h3>

                  <p className="event-venue">
                    <strong>Venue:</strong> {event.venue}
                  </p>

                  <p>
                    <strong>Date:</strong> {formatDate(event.date_time)}
                  </p>

                  <div className="event-card-footer">
                    <div>
                      <span className="event-price-label">
                        Ticket Price
                      </span>

                      <h3 className="event-price">
                        ₹{Number(event.ticket_price).toLocaleString("en-IN")}
                      </h3>
                    </div>

                    <div className="event-seats">
                      <span className="event-price-label">
                        Available Seats
                      </span>

                      <strong>{event.available_seats}</strong>
                    </div>
                  </div>

                  {/* Admin Actions */}
                  {isAdmin && (
                    <div className="event-admin-actions">
                      <button
                        className="edit-event-button"
                        onClick={() => handleEditClick(event)}
                      >
                        Edit Event
                      </button>

                      <button
                        className="delete-event-button"
                        onClick={() => handleDeleteEvent(event)}
                        disabled={deletingEventId === event.id}
                      >
                        {deletingEventId === event.id
                          ? "Deleting..."
                          : "Delete Event"}
                      </button>
                    </div>
                  )}

                  {/* Add Seats - Admin Only */}
                  {isAdmin && (
                    <div className="add-seats-section">
                      <label htmlFor={`add-seats-${event.id}`}>
                        Number of seats to add
                      </label>

                      <div className="add-seats-controls">
                        <input
                          id={`add-seats-${event.id}`}
                          type="number"
                          min="1"
                          step="1"
                          placeholder="Enter seats"
                          value={seatAdditions[event.id] ?? ""}
                          onChange={(e) =>
                            handleSeatAdditionChange(event.id, e.target.value)
                          }
                          disabled={addingSeatsEventId === event.id}
                        />

                        <button
                          type="button"
                          className="add-seats-button"
                          onClick={() => handleAddSeats(event.id)}
                          disabled={addingSeatsEventId === event.id}
                        >
                          {addingSeatsEventId === event.id
                            ? "Adding..."
                            : "Add Seats"}
                        </button>
                      </div>

                      {seatAdditionFeedback[event.id] && (
                        <p
                          className={`seat-addition-feedback ${seatAdditionFeedback[event.id].type}`}
                        >
                          {seatAdditionFeedback[event.id].message}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Ticket Booking */}
                  <div className="booking-section">
                    <label htmlFor={`tickets-${event.id}`}>
                      Number of Tickets
                    </label>

                    <input
                      id={`tickets-${event.id}`}
                      type="number"
                      min="1"
                      max={event.available_seats}
                      value={bookingQuantities[event.id] ?? "1"}
                      onChange={(e) =>
                        handleBookingQuantityChange(
                          event.id,
                          e.target.value
                        )
                      }
                      disabled={
                        event.available_seats === 0 ||
                        bookingLoadingEventId === event.id
                      }
                    />

                    <button
                      className="book-event-button"
                      onClick={() => handleBookEvent(event)}
                      disabled={
                        event.available_seats === 0 ||
                        bookingLoadingEventId === event.id
                      }
                    >
                      {event.available_seats === 0
                        ? "Sold Out"
                        : bookingLoadingEventId === event.id
                          ? "Booking..."
                          : "Book Tickets"}
                    </button>

                    {bookingFeedback[event.id] && (
                      <p
                        className={`booking-feedback ${
                          bookingFeedback[event.id].type
                        }`}
                      >
                        {bookingFeedback[event.id].message}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default EventDashboard;
