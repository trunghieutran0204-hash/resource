import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Container,
  Form,
  Row,
  Spinner,
} from "react-bootstrap";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";

function useQuery() {
  return new URLSearchParams(useLocation().search);
}

function formatCurrency(value) {
  return Number(value || 0).toLocaleString("vi-VN");
}

function formatShowtime(showtime, room) {
  const startDate = new Date(showtime.startTime);
  const date = startDate.toLocaleDateString("en-GB");
  const time = startDate.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return `${date} - ${time} | ${room?.roomName || "Unknown room"} | ${formatCurrency(showtime.price)} VND`;
}

function TicketBookingPage() {
  const navigate = useNavigate();
  const query = useQuery();
  const movieId = query.get("movie_id");
  const [movie, setMovie] = useState(null);
  const [showtimes, setShowtimes] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [users, setUsers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedShowtimeId, setSelectedShowtimeId] = useState("");
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [alertMessage, setAlertMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    if (!movieId) {
      setError(
        "Missing movie_id in URL. Please choose a movie from the movie list.",
      );
      setLoading(false);
      return;
    }

    setLoading(true);
    Promise.all([
      axios.get(`/movies/${movieId}`),
      axios.get(`/showtimes?movieId=${movieId}`),
      axios.get("/rooms"),
      axios.get("/tickets"),
      axios.get("/users"),
    ])
      .then(([movieRes, showtimeRes, roomsRes, ticketsRes, usersRes]) => {
        const sortedShowtimes = [...(showtimeRes.data || [])].sort(
          (a, b) => new Date(a.startTime) - new Date(b.startTime),
        );

        setMovie(movieRes.data);
        setShowtimes(sortedShowtimes);
        setRooms(roomsRes.data || []);
        setTickets(ticketsRes.data || []);
        setUsers(usersRes.data || []);
        setSelectedShowtimeId("");
        setSelectedSeats([]);
        setError("");
      })
      .catch(() => {
        setError(
          "Cannot load booking data. Please run json-server on port 9998.",
        );
      })
      .finally(() => setLoading(false));
  }, [movieId]);

  const selectedShowtime = useMemo(() => {
    return (
      showtimes.find((showtime) => showtime.id === selectedShowtimeId) || null
    );
  }, [showtimes, selectedShowtimeId]);

  const currentRoom = useMemo(() => {
    return rooms.find((room) => room.id === selectedShowtime?.roomId) || null;
  }, [rooms, selectedShowtime]);

  const occupiedSeats = useMemo(() => {
    return new Set(
      tickets
        .filter(
          (ticket) =>
            ticket.showTimeId === selectedShowtimeId &&
            ["booked", "paid"].includes((ticket.status || "").toLowerCase()),
        )
        .map((ticket) => ticket.seatId),
    );
  }, [tickets, selectedShowtimeId]);

  const totalPrice = useMemo(() => {
    if (!selectedShowtime || !currentRoom) {
      return 0;
    }

    return selectedSeats.reduce((total, seatId) => {
      const seat = currentRoom.seats.find((item) => item.id === seatId);
      const multiplier = seat?.type === "VIP" ? 1.2 : 1;
      return total + selectedShowtime.price * multiplier;
    }, 0);
  }, [currentRoom, selectedSeats, selectedShowtime]);

  const handleShowtimeChange = (showtimeId) => {
    setSelectedShowtimeId(showtimeId);
    setSelectedSeats([]);
    setAlertMessage("");
    setSuccessMessage("");
  };

  const handleSeatClick = (seatId) => {
    if (occupiedSeats.has(seatId)) {
      return;
    }

    setSelectedSeats((prev) =>
      prev.includes(seatId)
        ? prev.filter((item) => item !== seatId)
        : [...prev, seatId],
    );
    setAlertMessage("");
    setSuccessMessage("");
  };

  const refreshTickets = () => {
    return axios.get("/tickets").then((response) => {
      setTickets(response.data || []);
    });
  };

  const handleCreateTicket = () => {
    if (!selectedUserId) {
      setAlertMessage("Please select a user.");
      return;
    }

    if (!selectedShowtime) {
      setAlertMessage("Please select a showtime.");
      return;
    }

    if (selectedSeats.length === 0) {
      setAlertMessage("Please select at least one seat.");
      return;
    }

    setSubmitting(true);
    setAlertMessage("");
    setSuccessMessage("");

    const bookedAt = new Date().toISOString();
    const requests = selectedSeats.map((seatId) => {
      const seat = currentRoom.seats.find((item) => item.id === seatId);
      const multiplier = seat?.type === "VIP" ? 1.2 : 1;

      return axios.post("/tickets", {
        showTimeId: selectedShowtime.id,
        seatId,
        userId: selectedUserId,
        price: selectedShowtime.price * multiplier,
        status: "booked",
        bookedAt,
        paymentMethod: "cash",
      });
    });

    Promise.all(requests)
      .then(() => {
        setSuccessMessage("Tickets created successfully.");
        setSelectedSeats([]);
        return refreshTickets();
      })
      .catch(() => {
        setAlertMessage("Cannot create tickets. Please try again.");
      })
      .finally(() => setSubmitting(false));
  };

  if (loading) {
    return (
      <Container className="py-5 text-center">
        <Spinner animation="border" />
      </Container>
    );
  }

  if (error) {
    return (
      <Container className="py-5">
        <Alert variant="danger">{error}</Alert>
        <Button variant="secondary" onClick={() => navigate("/movies")}>
          Back to movies
        </Button>
      </Container>
    );
  }

  return (
    <Container className="py-4">
      <Button
        variant="secondary"
        className="mb-3"
        onClick={() => navigate("/movies")}
      >
        Back to movies
      </Button>

      <h1 className="mb-3">
        Create Ticket{movie?.title ? ` - ${movie.title}` : ""}
      </h1>

      {alertMessage && <Alert variant="warning">{alertMessage}</Alert>}
      {successMessage && <Alert variant="success">{successMessage}</Alert>}

      <Row className="g-4">
        <Col lg={4}>
          <Card className="mb-4">
            <Card.Header>Customer</Card.Header>
            <Card.Body>
              <Form.Select
                value={selectedUserId}
                onChange={(event) => setSelectedUserId(event.target.value)}
              >
                <option value="">Select user</option>
                {users.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name} - {user.role}
                  </option>
                ))}
              </Form.Select>
            </Card.Body>
          </Card>

          <Card>
            <Card.Header>Movie</Card.Header>
            <Card.Body>
              <Card.Title>{movie?.title}</Card.Title>
              <div className="mb-2">
                {(movie?.genre || []).map((genre) => (
                  <Badge
                    key={genre}
                    bg="secondary"
                    className="me-1 text-capitalize"
                  >
                    {genre}
                  </Badge>
                ))}
              </div>
              <Card.Text>Duration: {movie?.duration} minutes</Card.Text>
            </Card.Body>
          </Card>
        </Col>

        <Col lg={8}>
          <Card className="mb-4">
            <Card.Header>Showtimes</Card.Header>
            <Card.Body>
              {showtimes.length === 0 ? (
                <Alert variant="info" className="mb-0">
                  No showtime available for this movie.
                </Alert>
              ) : (
                <div className="d-grid gap-2">
                  {showtimes.map((showtime) => {
                    const room = rooms.find(
                      (item) => item.id === showtime.roomId,
                    );
                    const checked = selectedShowtimeId === showtime.id;

                    return (
                      <Form.Check
                        key={showtime.id}
                        type="radio"
                        id={`showtime-${showtime.id}`}
                        name="showtime"
                        className={`border rounded p-3 ${checked ? "bg-info bg-opacity-25" : ""}`}
                      >
                        <Form.Check.Input
                          type="radio"
                          checked={checked}
                          onChange={() => handleShowtimeChange(showtime.id)}
                        />
                        <Form.Check.Label className="ms-2">
                          {formatShowtime(showtime, room)}
                        </Form.Check.Label>
                      </Form.Check>
                    );
                  })}
                </div>
              )}
            </Card.Body>
          </Card>

          {selectedShowtime && currentRoom && (
            <Card className="mb-4">
              <Card.Header>Seat Map - {currentRoom.roomName}</Card.Header>
              <Card.Body>
                <div className="mb-3 d-flex flex-wrap gap-2">
                  <Badge style={{ backgroundColor: "#ffc107", color: "#000" }}>
                    VIP
                  </Badge>
                  <Badge style={{ backgroundColor: "#87CEEB", color: "#000" }}>
                    Normal
                  </Badge>
                  <Badge style={{ backgroundColor: "#dc3545" }}>Selected</Badge>
                  <Badge style={{ backgroundColor: "#adb5bd", color: "#000" }}>
                    Booked/Paid
                  </Badge>
                </div>

                <Row xs={3} sm={4} md={6} className="g-2">
                  {currentRoom.seats.map((seat) => {
                    const occupied = occupiedSeats.has(seat.id);
                    const selected = selectedSeats.includes(seat.id);
                    const backgroundColor = occupied
                      ? "#adb5bd"
                      : selected
                        ? "#dc3545"
                        : seat.type === "VIP"
                          ? "#ffc107"
                          : "#87CEEB";

                    return (
                      <Col key={seat.id}>
                        <Button
                          disabled={occupied}
                          className="w-100 border-0"
                          style={{ backgroundColor, color: "#000" }}
                          onClick={() => handleSeatClick(seat.id)}
                        >
                          {seat.id}
                          <br />
                          <small>{seat.type}</small>
                        </Button>
                      </Col>
                    );
                  })}
                </Row>
              </Card.Body>
            </Card>
          )}

          <Card>
            <Card.Header>Summary</Card.Header>
            <Card.Body>
              <p>
                Selected seats:{" "}
                {selectedSeats.length > 0 ? selectedSeats.join(", ") : "None"}
              </p>
              <h4>Total: {formatCurrency(totalPrice)} VND</h4>
              <Button
                variant="primary"
                disabled={submitting}
                onClick={handleCreateTicket}
              >
                {submitting ? "Creating..." : "Create Ticket"}
              </Button>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
}

export default TicketBookingPage;
