import React, { useState, useEffect } from 'react';
import { Card, Form, Button, Row, Col, Table, Alert, Modal } from 'react-bootstrap';
import { getGeofences, createGeofence, deleteGeofence } from '../services/api';

const GeofenceManager = ({ apiKey }) => {
  const [geofences, setGeofences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    center_lat: '',
    center_lng: '',
    radius: 100,
    geofence_type: 'circle',
    polygon_coords: []
  });

  useEffect(() => {
    loadGeofences();
  }, []);

  const loadGeofences = async () => {
    try {
      const response = await getGeofences();
      setGeofences(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error loading geofences:', error);
      setError('Failed to load geofences');
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      const geofenceData = {
        ...formData,
        center_lat: parseFloat(formData.center_lat),
        center_lng: parseFloat(formData.center_lng),
        radius: parseFloat(formData.radius)
      };

      await createGeofence(geofenceData);
      setSuccess('Geofence created successfully!');
      setShowModal(false);
      setFormData({
        name: '',
        center_lat: '',
        center_lng: '',
        radius: 100,
        geofence_type: 'circle',
        polygon_coords: []
      });
      loadGeofences();
    } catch (error) {
      console.error('Error creating geofence:', error);
      setError('Failed to create geofence');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this geofence?')) {
      try {
        await deleteGeofence(id);
        setSuccess('Geofence deleted successfully!');
        loadGeofences();
      } catch (error) {
        console.error('Error deleting geofence:', error);
        setError('Failed to delete geofence');
      }
    }
  };

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setFormData(prev => ({
            ...prev,
            center_lat: position.coords.latitude.toFixed(6),
            center_lng: position.coords.longitude.toFixed(6)
          }));
        },
        (error) => {
          console.error('Error getting location:', error);
          setError('Failed to get current location');
        }
      );
    }
  };

  if (loading) {
    return (
      <div className="text-center p-4">
        <div className="spinner-border" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
        <p className="mt-2">Loading geofences...</p>
      </div>
    );
  }

  return (
    <div>
      <Row>
        <Col md={8}>
          <Card>
            <Card.Header className="d-flex justify-content-between align-items-center">
              <h5 className="mb-0">Geofences</h5>
              <Button variant="primary" onClick={() => setShowModal(true)}>
                + Add Geofence
              </Button>
            </Card.Header>
            <Card.Body>
              {error && <Alert variant="danger">{error}</Alert>}
              {success && <Alert variant="success">{success}</Alert>}
              
              <Table striped bordered hover>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Type</th>
                    <th>Center</th>
                    <th>Radius</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {geofences.map(geofence => (
                    <tr key={geofence.id}>
                      <td>{geofence.name}</td>
                      <td>
                        <span className={`badge ${geofence.geofence_type === 'circle' ? 'bg-primary' : 'bg-info'}`}>
                          {geofence.geofence_type}
                        </span>
                      </td>
                      <td>
                        {geofence.center_lat.toFixed(4)}, {geofence.center_lng.toFixed(4)}
                      </td>
                      <td>{geofence.radius}m</td>
                      <td>{new Date(geofence.created_at).toLocaleDateString()}</td>
                      <td>
                        <Button 
                          variant="danger" 
                          size="sm" 
                          onClick={() => handleDelete(geofence.id)}
                        >
                          Delete
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
              
              {geofences.length === 0 && (
                <div className="text-center text-muted py-4">
                  No geofences found. Create your first geofence to get started.
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>
        <Col md={4}>
          <Card>
            <Card.Header>
              <h6 className="mb-0">Quick Stats</h6>
            </Card.Header>
            <Card.Body>
              <div className="mb-3">
                <strong>Total Geofences:</strong> {geofences.length}
              </div>
              <div className="mb-3">
                <strong>Circular:</strong> {geofences.filter(g => g.geofence_type === 'circle').length}
              </div>
              <div className="mb-3">
                <strong>Polygon:</strong> {geofences.filter(g => g.geofence_type === 'polygon').length}
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Create Geofence Modal */}
      <Modal show={showModal} onHide={() => setShowModal(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>Create New Geofence</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleSubmit}>
          <Modal.Body>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Name</Form.Label>
                  <Form.Control
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    required
                    placeholder="Enter geofence name"
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Type</Form.Label>
                  <Form.Select
                    name="geofence_type"
                    value={formData.geofence_type}
                    onChange={handleInputChange}
                  >
                    <option value="circle">Circle</option>
                    <option value="polygon">Polygon</option>
                  </Form.Select>
                </Form.Group>
              </Col>
            </Row>
            
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Latitude</Form.Label>
                  <Form.Control
                    type="number"
                    step="any"
                    name="center_lat"
                    value={formData.center_lat}
                    onChange={handleInputChange}
                    required
                    placeholder="e.g., 28.6139"
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Longitude</Form.Label>
                  <Form.Control
                    type="number"
                    step="any"
                    name="center_lng"
                    value={formData.center_lng}
                    onChange={handleInputChange}
                    required
                    placeholder="e.g., 77.2090"
                  />
                </Form.Group>
              </Col>
            </Row>
            
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Radius (meters)</Form.Label>
                  <Form.Control
                    type="number"
                    name="radius"
                    value={formData.radius}
                    onChange={handleInputChange}
                    min="1"
                    placeholder="100"
                  />
                </Form.Group>
              </Col>
              <Col md={6} className="d-flex align-items-end">
                <Button 
                  variant="outline-secondary" 
                  onClick={getCurrentLocation}
                  className="mb-3"
                >
                  📍 Use My Location
                </Button>
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Create Geofence
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
};

export default GeofenceManager;
