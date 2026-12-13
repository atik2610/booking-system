
import { useEffect, useState } from "react";
import {
  getUpcomingEvents,
  searchEvents,
  updateEvent,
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

  const [editingEvent, setEditingEvent] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState("");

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

  const handleFilterChange = (e) => {
    const { name, value } = e.target;

    setFilters((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSearch = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);
      setError("");

      const data = await searchEvents(filters);
      setEvents(data);
    } catch (err) {
      if (err.status === 401) {
        setError("Your session has expired. Please log in again.");
      } else if (err.status === 400) {
        setError("Invalid search filters. Please check your inputs.");
      } else {
        setError("Unable to search events. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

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

  const handleEditChange = (e) => {
    const { name, value } = e.target;

    setEditForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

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

  const handleCancelEdit = () => {
    setEditingEvent(null);
    setEditForm({});
    setEditError("");
  };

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

                  {isAdmin && (
                    <button
                      className="edit-event-button"
                      onClick={() => handleEditClick(event)}
                    >
                      Edit Event
                    </button>
                  )}

                  <button
                    className="book-event-button"
                    disabled={event.available_seats === 0}
                    onClick={() =>
                      alert("Booking functionality coming soon!")
                    }
                  >
                    {event.available_seats === 0
                      ? "Sold Out"
                      : "Book Tickets"}
                  </button>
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
