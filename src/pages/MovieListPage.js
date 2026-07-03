import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Container,
  Form,
  ListGroup,
  Row,
  Spinner,
} from "react-bootstrap";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import movieThumbnail from "../assest/movie_thumbnail.png";

function normalizeStatus(status) {
  if (!status) {
    return "";
  }

  return status.trim().replace(/-/g, "_").toUpperCase();
}

function MovieListPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const status = new URLSearchParams(location.search).get("status");
  const [movies, setMovies] = useState([]);
  const [allMovies, setAllMovies] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedGenres, setSelectedGenres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const statusFilter = normalizeStatus(status);
    const movieUrl = statusFilter
      ? `/movies?status=${statusFilter}`
      : "/movies";

    setLoading(true);
    Promise.all([axios.get(movieUrl), axios.get("/movies")])
      .then(([movieRes, allMovieRes]) => {
        setMovies(movieRes.data || []);
        setAllMovies(allMovieRes.data || []);
        setError("");
      })
      .catch(() => {
        setError(
          "Không thể tải dữ liệu phim. Hãy khởi động json-server trên cổng 9998.",
        );
      })
      .finally(() => setLoading(false));
  }, [status]);

  const genres = useMemo(() => {
    const genreSet = new Set();
    allMovies.forEach((movie) => {
      (movie.genre || []).forEach((genre) => genreSet.add(genre));
    });
    return Array.from(genreSet).sort();
  }, [allMovies]);

  const filteredMovies = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return movies.filter((movie) => {
      const title = (movie.title || "").toLowerCase();
      const matchesSearch = !keyword || title.startsWith(keyword);
      const matchesGenre =
        selectedGenres.length === 0 ||
        (movie.genre || []).some((genre) => selectedGenres.includes(genre));

      return matchesSearch && matchesGenre;
    });
  }, [movies, search, selectedGenres]);

  const handleGenreChange = (genre) => {
    setSelectedGenres((prev) =>
      prev.includes(genre)
        ? prev.filter((item) => item !== genre)
        : [...prev, genre],
    );
  };

  return (
    <Container className="py-4">
      <h1 className="mb-4">Movie List</h1>

      <Form.Group className="mb-4" controlId="searchMovie">
        <Form.Control
          type="text"
          placeholder="Search movie title..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </Form.Group>

      <Row>
        <Col md={3} className="mb-4">
          <Card>
            <Card.Header>Genres</Card.Header>
            <ListGroup variant="flush">
              {genres.map((genre) => (
                <ListGroup.Item key={genre}>
                  <Form.Check
                    type="checkbox"
                    id={`genre-${genre}`}
                    label={genre}
                    checked={selectedGenres.includes(genre)}
                    onChange={() => handleGenreChange(genre)}
                    className="text-capitalize"
                  />
                </ListGroup.Item>
              ))}
            </ListGroup>
          </Card>
        </Col>

        <Col md={9}>
          {loading ? (
            <div className="py-5 text-center">
              <Spinner animation="border" />
            </div>
          ) : error ? (
            <Alert variant="danger">{error}</Alert>
          ) : filteredMovies.length === 0 ? (
            <Alert variant="warning">No movies found.</Alert>
          ) : (
            <Row xs={1} md={2} lg={3} className="g-4">
              {filteredMovies.map((movie) => (
                <Col key={movie.id}>
                  <Card className="h-100">
                    <Card.Img
                      variant="top"
                      src={movieThumbnail}
                      alt={`${movie.title} thumbnail`}
                    />
                    <Card.Body className="d-flex flex-column">
                      <Card.Title>{movie.title}</Card.Title>
                      <div className="mb-2">
                        {(movie.genre || []).map((genre) => (
                          <Badge
                            key={genre}
                            bg="secondary"
                            className="me-1 text-capitalize"
                          >
                            {genre}
                          </Badge>
                        ))}
                      </div>
                      <Card.Text className="mb-3">
                        Duration: {movie.duration} minutes
                      </Card.Text>
                      <Button
                        variant="primary"
                        className="mt-auto"
                        onClick={() =>
                          navigate(`/tickets/create?movie_id=${movie.id}`)
                        }
                      >
                        Create Ticket
                      </Button>
                    </Card.Body>
                  </Card>
                </Col>
              ))}
            </Row>
          )}
        </Col>
      </Row>
    </Container>
  );
}

export default MovieListPage;
