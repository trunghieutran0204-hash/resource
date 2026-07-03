import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import MovieListPage from "./pages/MovieListPage";
import TicketBookingPage from "./pages/TicketBookingPage";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/movies" replace />} />
        <Route path="/movies" element={<MovieListPage />} />
        <Route path="/tickets/create" element={<TicketBookingPage />} />
        <Route path="*" element={<Navigate to="/movies" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
