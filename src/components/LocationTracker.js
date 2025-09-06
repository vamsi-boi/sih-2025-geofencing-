import React, { useState, useEffect, useRef } from 'react';
import { Card, Button, Alert, Row, Col, Form, Badge } from 'react-bootstrap';
import { checkLocation } from '../services/api';

const LocationTracker = () => {
  const [isTracking, setIsTracking] = useState(false);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [locationHistory, setLocationHistory] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [userId, setUserId] = useState('tourist_001');
  const [watchId, setWatchId] = useState(null);
  const [events, setEvents] = useState([]);

  const handleLocationUpdate = async (position) => {
    const location = {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      accuracy: position.coords.accuracy,
      timestamp: new Date().toISOString()
    };

    setCurrentLocation(location);
    setLocationHistory(prev => [location, ...prev.slice(0, 9)]); // Keep last 10 locations

    try {
      const response = await checkLocation({
        latitude: location.latitude,
        longitude: location.longitude,
        user_id: userId,
        accuracy: location.accuracy
      });

      if (response.data.events && response.data.events.length > 0) {
        setEvents(prev => [...response.data.events, ...prev.slice(0, 9)]);
        setSuccess(`Geofence events detected: ${response.data.events.length}`);
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch (error) {
      console.error('Error checking location:', error);
      setError('Failed to check location against geofences');
      setTimeout(() => setError(''), 3000);
    }
  };

  const startTracking = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by this browser');
      return;
    }

    setError('');
    setSuccess('');

    const options = {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0
    };

    const id = navigator.geolocation.watchPosition(
      handleLocationUpdate,
      (error) => {
        console.error('Geolocation error:', error);
        switch (error.code) {
          case error.PERMISSION_DENIED:
            setError('Location access denied by user');
            break;
          case error.POSITION_UNAVAILABLE:
            setError('Location information unavailable');
            break;
          case error.TIMEOUT:
            setError('Location request timed out');
            break;
          default:
            setError('Unknown location error');
            break;
        }
        setIsTracking(false);
      },
      options
    );

    setWatchId(id);
    setIsTracking(true);
    setSuccess('Location tracking started');
    setTimeout(() => setSuccess(''), 3000);
  };

  const stopTracking = () => {
    if (watchId) {
      navigator.geolocation.clearWatch(watchId);
      setWatchId(null);
    }
    setIsTracking(false);
    setSuccess('Location tracking stopped');
    setTimeout(() => setSuccess(''), 3000);
  };

  const getCurrentLocationOnce = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by this browser');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      handleLocationUpdate,
      (error) => {
        console.error('Geolocation error:', error);
        setError('Failed to get current location');
        setTimeout(() => setError(''), 3000);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000
      }
    );
  };

  const formatDistance = (meters) => {
    if (meters < 1000) {
      return `${Math.round(meters)}m`;
    } else {
      return `${(meters / 1000).toFixed(1)}km`;
    }
  };

  return (
    <div>
      <Row>
        <Col md={6}>
          <Card>
            <Card.Header>
              <h5 className="mb-0">Location Tracking</h5>
            </Card.Header>
            <Card.Body>
              {error && <Alert variant="danger">{error}</Alert>}
              {success && <Alert variant="success">{success}</Alert>}
              
              <Form.Group className="mb-3">
                <Form.Label>User ID</Form.Label>
                <Form.Control
                  type="text"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  placeholder="Enter user ID"
                />
              </Form.Group>

              <div className="d-grid gap-2 mb-3">
                {!isTracking ? (
                  <Button variant="success" onClick={startTracking}>
                    🎯 Start Tracking
                  </Button>
                ) : (
                  <Button variant="danger" onClick={stopTracking}>
                    ⏹️ Stop Tracking
                  </Button>
                )}
                
                <Button variant="outline-primary" onClick={getCurrentLocationOnce}>
                  📍 Get Current Location
                </Button>
              </div>

              {currentLocation && (
                <Card className="bg-light">
                  <Card.Body>
                    <h6>Current Location</h6>
                    <div className="row">
                      <div className="col-6">
                        <strong>Latitude:</strong><br />
                        <code>{currentLocation.latitude.toFixed(6)}</code>
                      </div>
                      <div className="col-6">
                        <strong>Longitude:</strong><br />
                        <code>{currentLocation.longitude.toFixed(6)}</code>
                      </div>
                    </div>
                    <div className="mt-2">
                      <strong>Accuracy:</strong> {formatDistance(currentLocation.accuracy)}<br />
                      <strong>Time:</strong> {new Date(currentLocation.timestamp).toLocaleString()}
                    </div>
                  </Card.Body>
                </Card>
              )}
            </Card.Body>
          </Card>
        </Col>
        
        <Col md={6}>
          <Card>
            <Card.Header>
              <h6 className="mb-0">Recent Events</h6>
            </Card.Header>
            <Card.Body>
              {events.length === 0 ? (
                <div className="text-center text-muted py-3">
                  No geofence events yet
                </div>
              ) : (
                events.map((event, index) => (
                  <div key={index} className={`event-card event-${event.event_type} mb-2`}>
                    <div className="d-flex justify-content-between align-items-center">
                      <div>
                        <strong>{event.geofence_name}</strong>
                        <br />
                        <small className="text-muted">{event.event_type}</small>
                      </div>
                      <Badge bg={event.event_type === 'enter' ? 'success' : 'danger'}>
                        {event.event_type}
                      </Badge>
                    </div>
                    <small className="text-muted">
                      {new Date(event.timestamp).toLocaleString()}
                    </small>
                  </div>
                ))
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Row className="mt-3">
        <Col>
          <Card>
            <Card.Header>
              <h6 className="mb-0">Location History</h6>
            </Card.Header>
            <Card.Body>
              {locationHistory.length === 0 ? (
                <div className="text-center text-muted py-3">
                  No location history yet
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-sm">
                    <thead>
                      <tr>
                        <th>Time</th>
                        <th>Latitude</th>
                        <th>Longitude</th>
                        <th>Accuracy</th>
                      </tr>
                    </thead>
                    <tbody>
                      {locationHistory.map((location, index) => (
                        <tr key={index}>
                          <td>
                            <small>{new Date(location.timestamp).toLocaleTimeString()}</small>
                          </td>
                          <td>
                            <code>{location.latitude.toFixed(6)}</code>
                          </td>
                          <td>
                            <code>{location.longitude.toFixed(6)}</code>
                          </td>
                          <td>
                            <small>{formatDistance(location.accuracy)}</small>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default LocationTracker;
