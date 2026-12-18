import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { Navbar, Nav, Container } from 'react-bootstrap';
import MapView from './components/MapView';
import GeofenceManager from './components/GeofenceManager';
import EventLog from './components/EventLog';
import LocationTracker from './components/LocationTracker';
import { getConfig } from './services/api';

function App() {
  const [apiKey, setApiKey] = useState('');

  useEffect(() => {
    const loadConfig = async () => {
      try {
        // Axios puts the response body in .data
        const { data } = await getConfig();
        setApiKey(data.google_maps_api_key);
      } catch (error) {
        console.error('Failed to load config:', error);
      }
    };
    loadConfig();
  }, []);

  return (
    <Router>
      <div className="App">
        <Navbar bg="light" expand="lg" className="mb-4">
          <Container>
            <Navbar.Brand as={Link} to="/">
              🗺️ Geofencing App - SIH 2025
            </Navbar.Brand>
            <Navbar.Toggle aria-controls="basic-navbar-nav" />
            <Navbar.Collapse id="basic-navbar-nav">
              <Nav className="me-auto">
                <Nav.Link as={Link} to="/">Map View</Nav.Link>
                <Nav.Link as={Link} to="/geofences">Manage Geofences</Nav.Link>
                <Nav.Link as={Link} to="/events">Event Log</Nav.Link>
                <Nav.Link as={Link} to="/tracker">Location Tracker</Nav.Link>
              </Nav>
            </Navbar.Collapse>
          </Container>
        </Navbar>

        <Container>
          <Routes>
            <Route path="/" element={<MapView apiKey={apiKey} />} />
            <Route path="/geofences" element={<GeofenceManager apiKey={apiKey} />} />
            <Route path="/events" element={<EventLog />} />
            <Route path="/tracker" element={<LocationTracker />} />
          </Routes>
        </Container>
      </div>
    </Router>
  );
}

export default App;
