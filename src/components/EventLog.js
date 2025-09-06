import React, { useState, useEffect } from 'react';
import { Card, Table, Badge, Alert, Button, Row, Col } from 'react-bootstrap';
import { getEvents } from '../services/api';

const EventLog = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadEvents();
    // Refresh events every 30 seconds
    const interval = setInterval(loadEvents, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadEvents = async () => {
    try {
      const response = await getEvents();
      setEvents(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error loading events:', error);
      setError('Failed to load events');
      setLoading(false);
    }
  };

  const getEventBadgeVariant = (eventType) => {
    return eventType === 'enter' ? 'success' : 'danger';
  };

  const getEventIcon = (eventType) => {
    return eventType === 'enter' ? '🚪' : '🚪';
  };

  if (loading) {
    return (
      <div className="text-center p-4">
        <div className="spinner-border" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
        <p className="mt-2">Loading events...</p>
      </div>
    );
  }

  return (
    <div>
      <Row>
        <Col md={8}>
          <Card>
            <Card.Header className="d-flex justify-content-between align-items-center">
              <h5 className="mb-0">Geofence Events</h5>
              <Button variant="outline-primary" onClick={loadEvents}>
                🔄 Refresh
              </Button>
            </Card.Header>
            <Card.Body>
              {error && <Alert variant="danger">{error}</Alert>}
              
              <Table striped bordered hover>
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Geofence</th>
                    <th>User</th>
                    <th>Event</th>
                    <th>Location</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map(event => (
                    <tr key={event.id}>
                      <td>
                        <small>
                          {new Date(event.timestamp).toLocaleString()}
                        </small>
                      </td>
                      <td>
                        <strong>{event.geofence_name}</strong>
                      </td>
                      <td>
                        <code>{event.user_id}</code>
                      </td>
                      <td>
                        <Badge bg={getEventBadgeVariant(event.event_type)}>
                          {getEventIcon(event.event_type)} {event.event_type.toUpperCase()}
                        </Badge>
                      </td>
                      <td>
                        <small>
                          {event.latitude.toFixed(4)}, {event.longitude.toFixed(4)}
                        </small>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
              
              {events.length === 0 && (
                <div className="text-center text-muted py-4">
                  No events recorded yet. Events will appear here when tourists enter or exit geofences.
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>
        <Col md={4}>
          <Card>
            <Card.Header>
              <h6 className="mb-0">Event Statistics</h6>
            </Card.Header>
            <Card.Body>
              <div className="mb-3">
                <strong>Total Events:</strong> {events.length}
              </div>
              <div className="mb-3">
                <strong>Enter Events:</strong> {events.filter(e => e.event_type === 'enter').length}
              </div>
              <div className="mb-3">
                <strong>Exit Events:</strong> {events.filter(e => e.event_type === 'exit').length}
              </div>
              <div className="mb-3">
                <strong>Unique Users:</strong> {new Set(events.map(e => e.user_id)).size}
              </div>
              <div className="mb-3">
                <strong>Unique Geofences:</strong> {new Set(events.map(e => e.geofence_name)).size}
              </div>
            </Card.Body>
          </Card>
          
          <Card className="mt-3">
            <Card.Header>
              <h6 className="mb-0">Recent Activity</h6>
            </Card.Header>
            <Card.Body>
              {events.slice(0, 5).map(event => (
                <div key={event.id} className={`event-card event-${event.event_type} mb-2`}>
                  <div className="d-flex justify-content-between align-items-center">
                    <div>
                      <strong>{event.geofence_name}</strong>
                      <br />
                      <small className="text-muted">{event.user_id}</small>
                    </div>
                    <Badge bg={getEventBadgeVariant(event.event_type)}>
                      {event.event_type}
                    </Badge>
                  </div>
                  <small className="text-muted">
                    {new Date(event.timestamp).toLocaleString()}
                  </small>
                </div>
              ))}
              
              {events.length === 0 && (
                <div className="text-center text-muted">
                  <small>No recent activity</small>
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default EventLog;
