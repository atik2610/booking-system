
import { useEffect, useState } from "react";
import { getUpcomingEvents } from "../services/eventService";

function EventDashboard({ onLogout, onCreateEvent }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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
            No upcoming events available right now.
          </p>
        )}

        {!loading && !error && events.length > 0 && (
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

                <button
                  className="book-event-button"
                  disabled={event.available_seats === 0}
                  onClick={() => alert("Booking functionality coming soon!")}
                >
                  {event.available_seats === 0
                    ? "Sold Out"
                    : "Book Tickets"}
                </button>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default EventDashboard;
