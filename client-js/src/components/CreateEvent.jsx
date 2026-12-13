
import { useState } from "react";
import { createEvent } from "../services/eventService";

function CreateEvent({ onLogout, onBack, onCreated }) {
  const initialFormData = {
    event_code: "",
    name: "",
    venue: "",
    category: "concert",
    date_time: "",
    ticket_price: "",
    total_seats: "",
  };

  const [formData, setFormData] = useState(initialFormData);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    const date = new Date(formData.date_time);
    const price = Number(formData.ticket_price);
    const seats = Number(formData.total_seats);

    if (Number.isNaN(date.getTime())) {
      setError("Please enter a valid event date and time.");
      return;
    }

    if (!Number.isFinite(price) || price < 0) {
      setError("Please enter a valid ticket price.");
      return;
    }

    if (!Number.isInteger(seats) || seats < 1) {
      setError("Total seats must be a positive whole number.");
      return;
    }

    try {
      setLoading(true);

      const eventData = {
        ...formData,
        date_time: date.toISOString(),
        ticket_price: price.toFixed(2),
        total_seats: seats,
      };

      const createdEvent = await createEvent(eventData);

      setSuccess(`Event "${createdEvent.name}" created successfully!`);
      setFormData(initialFormData);

      if (onCreated) {
        onCreated(createdEvent);
      }
    } catch (err) {
      if (err.status === 401) {
        setError("Your session has expired. Please log in again.");
      } else if (err.status === 403) {
        setError("Access denied. Only admins can create events.");
      } else if (err.data) {
        const messages = Object.entries(err.data).map(([field, errors]) => {
          const message = Array.isArray(errors)
            ? errors.join(", ")
            : errors;

          return `${field}: ${message}`;
        });

        setError(messages.join(" | "));
      } else {
        setError("Unable to create event. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="event-page">
      <div className="event-card">
        <div className="event-header">
          <div>
            <h1>Create Event</h1>
            <p>Add a new event to the booking platform.</p>
          </div>

          <button
            type="button"
            className="logout-button"
            onClick={onLogout}
          >
            Logout
          </button>
        </div>

        <button
          type="button"
          className="reset-button"
          onClick={onBack}
          disabled={loading}
        >
          Back to Dashboard
        </button>

        <form onSubmit={handleSubmit}>
          <div className="event-form-group">
            <label htmlFor="event_code">Event Code</label>
            <input
              id="event_code"
              name="event_code"
              value={formData.event_code}
              onChange={handleChange}
              placeholder="EVT001"
              required
            />
          </div>

          <div className="event-form-group">
            <label htmlFor="event-name">Event Name</label>
            <input
              id="event-name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Enter event name"
              required
            />
          </div>

          <div className="event-form-group">
            <label htmlFor="venue">Venue</label>
            <input
              id="venue"
              name="venue"
              value={formData.venue}
              onChange={handleChange}
              placeholder="Enter event venue"
              required
            />
          </div>

          <div className="event-form-group">
            <label htmlFor="category">Category</label>
            <select
              id="category"
              name="category"
              value={formData.category}
              onChange={handleChange}
              required
            >
              <option value="concert">Concert</option>
              <option value="conference">Conference</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div className="event-form-group">
            <label htmlFor="date_time">Event Date and Time</label>
            <input
              type="datetime-local"
              id="date_time"
              name="date_time"
              value={formData.date_time}
              onChange={handleChange}
              required
            />
          </div>

          <div className="event-form-row">
            <div className="event-form-group">
              <label htmlFor="ticket_price">Ticket Price</label>
              <input
                type="number"
                id="ticket_price"
                name="ticket_price"
                min="0"
                step="0.01"
                value={formData.ticket_price}
                onChange={handleChange}
                placeholder="999.00"
                required
              />
            </div>

            <div className="event-form-group">
              <label htmlFor="total_seats">Total Seats</label>
              <input
                type="number"
                id="total_seats"
                name="total_seats"
                min="1"
                step="1"
                value={formData.total_seats}
                onChange={handleChange}
                placeholder="500"
                required
              />
            </div>
          </div>

          {error && <div className="event-error">{error}</div>}
          {success && <div className="event-success">{success}</div>}

          <button
            type="submit"
            className="event-submit-button"
            disabled={loading}
          >
            {loading ? "Creating Event..." : "Create Event"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default CreateEvent;
