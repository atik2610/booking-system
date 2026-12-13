
const API_URL = "/api";

export const createEvent = async (eventData) => {
  const accessToken = localStorage.getItem("accessToken");

  const response = await fetch(`${API_URL}/events/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(eventData),
  });

  const data = await response.json();

  if (!response.ok) {
    throw {
      status: response.status,
      data,
    };
  }

  return data;
};

export const getUpcomingEvents = async () => {
  const accessToken = localStorage.getItem("accessToken");

  const response = await fetch(`${API_URL}/events/`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw {
      status: response.status,
      data,
    };
  }

  return data;
};

export const searchEvents = async (filters) => {
  const accessToken = localStorage.getItem("accessToken");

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
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw { status: response.status, data };
  }

  return data;
};


export const updateEvent = async (eventId, eventData) => {
  const accessToken = localStorage.getItem("accessToken");

  const response = await fetch(`${API_URL}/events/${eventId}/`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(eventData),
  });

  const data = await response.json();

  if (!response.ok) {
    throw { status: response.status, data };
  }

  return data;
};


export const deleteEvent = async (eventId) => {
  const accessToken = localStorage.getItem("accessToken");

  const response = await fetch(`${API_URL}/events/${eventId}/`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    const data = await response.json();
    throw { status: response.status, data };
  }

  return true;
};


export const bookEvent = async (eventId, bookingData) => {
  const response = await fetch(`${API_URL}/events/${eventId}/book/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
    },
    body: JSON.stringify(bookingData),
  });

  return handleResponse(response);
};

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

export const getMyBookings = async () => {
  const response = await fetch(`${API_URL}/bookings/me/`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${getAccessToken()}`,
    },
  });

  return handleResponse(response);
};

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