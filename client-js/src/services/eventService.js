
const API_URL = "/api";

// Get JWT access token
const getAccessToken = () => {
  return localStorage.getItem("accessToken");
};

// Common response handler
const handleResponse = async (response) => {
  const contentType = response.headers.get("content-type");

  let data = null;

  if (contentType && contentType.includes("application/json")) {
    data = await response.json();
  } else if (response.status !== 204) {
    const text = await response.text();

    if (!response.ok) {
      throw {
        status: response.status,
        data: { detail: text || "Request failed." },
      };
    }
  }

  if (!response.ok) {
    throw {
      status: response.status,
      data,
    };
  }

  return data;
};

// Create event
export const createEvent = async (eventData) => {
  const response = await fetch(`${API_URL}/events/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getAccessToken()}`,
    },
    body: JSON.stringify(eventData),
  });

  return handleResponse(response);
};

// Get upcoming events
export const getUpcomingEvents = async () => {
  const response = await fetch(`${API_URL}/events/`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${getAccessToken()}`,
    },
  });

  return handleResponse(response);
};

// Search events
export const searchEvents = async (filters) => {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== "" && value !== null && value !== undefined) {
      params.append(key, value);
    }
  });

  const response = await fetch(
    `${API_URL}/events/search/?${params.toString()}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${getAccessToken()}`,
      },
    }
  );

  return handleResponse(response);
};

// Update event
export const updateEvent = async (eventId, eventData) => {
  const response = await fetch(`${API_URL}/events/${eventId}/`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getAccessToken()}`,
    },
    body: JSON.stringify(eventData),
  });

  return handleResponse(response);
};

// Delete event
export const deleteEvent = async (eventId) => {
  const response = await fetch(`${API_URL}/events/${eventId}/`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${getAccessToken()}`,
    },
  });

  return handleResponse(response);
};

// Book tickets
export const bookEvent = async (eventId, tickets) => {
  const response = await fetch(`${API_URL}/events/${eventId}/book/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getAccessToken()}`,
    },
    body: JSON.stringify({ tickets }),
  });

  return handleResponse(response);
};

// Add seats (Admin only)
export const addSeats = async (eventId, seats) => {
  const response = await fetch(`${API_URL}/events/${eventId}/add-seats/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getAccessToken()}`,
    },
    body: JSON.stringify({ seats }),
  });

  return handleResponse(response);
};

// Get logged-in user's bookings
export const getMyBookings = async () => {
  const response = await fetch(`${API_URL}/bookings/me/`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${getAccessToken()}`,
    },
  });

  return handleResponse(response);
};

// Cancel booking
export const cancelBooking = async (bookingId) => {
  const response = await fetch(
    `${API_URL}/bookings/${bookingId}/cancel/`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${getAccessToken()}`,
      },
    }
  );

  return handleResponse(response);
};
