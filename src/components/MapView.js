import React, { useEffect, useRef, useState } from 'react';
import { Loader } from '@googlemaps/js-api-loader';
import { Card, Row, Col, Button, Alert } from 'react-bootstrap';
import { getGeofences, getTouristLocations } from '../services/api';

/* global google */

const MapView = ({ apiKey }) => {
  const mapRef = useRef(null);
  const [map, setMap] = useState(null);
  const [geofences, setGeofences] = useState([]);
  const [touristLocations, setTouristLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (apiKey) {
      initializeMap();
      loadData();
    }
  }, [apiKey]);

  const initializeMap = async () => {
    try {
      const loader = new Loader({
        apiKey: apiKey,
        version: 'weekly',
        libraries: ['geometry']
      });

      const google = await loader.load();
      
      const mapInstance = new google.maps.Map(mapRef.current, {
        center: { lat: 28.6139, lng: 77.2090 }, // New Delhi coordinates
        zoom: 12,
        mapTypeId: google.maps.MapTypeId.ROADMAP
      });

      setMap(mapInstance);
      setLoading(false);
    } catch (error) {
      console.error('Error loading Google Maps:', error);
      setError('Failed to load Google Maps. Please check your API key.');
      setLoading(false);
    }
  };

  const loadData = async () => {
    try {
      const [geofencesResponse, locationsResponse] = await Promise.all([
        getGeofences(),
        getTouristLocations()
      ]);
      
      setGeofences(geofencesResponse.data);
      setTouristLocations(locationsResponse.data);
    } catch (error) {
      console.error('Error loading data:', error);
      setError('Failed to load geofences and locations');
    }
  };

  useEffect(() => {
    if (map && geofences.length > 0) {
      renderGeofences();
    }
  }, [map, geofences]);

  useEffect(() => {
    if (map && touristLocations.length > 0) {
      renderTouristLocations();
    }
  }, [map, touristLocations]);

  const renderGeofences = () => {
    if (!map) return;

    geofences.forEach(geofence => {
      if (geofence.geofence_type === 'circle') {
        const circle = new google.maps.Circle({
          strokeColor: '#FF0000',
          strokeOpacity: 0.8,
          strokeWeight: 2,
          fillColor: '#FF0000',
          fillOpacity: 0.35,
          map: map,
          center: {
            lat: geofence.center_lat,
            lng: geofence.center_lng
          },
          radius: geofence.radius
        });

        const infoWindow = new google.maps.InfoWindow({
          content: `
            <div>
              <h6>${geofence.name}</h6>
              <p>Type: Circle</p>
              <p>Radius: ${geofence.radius}m</p>
            </div>
          `
        });

        circle.addListener('click', () => {
          infoWindow.open(map, circle);
        });
      } else if (geofence.geofence_type === 'polygon' && geofence.polygon_coords) {
        const polygon = new google.maps.Polygon({
          paths: geofence.polygon_coords.map(coord => ({
            lat: coord.lat,
            lng: coord.lng
          })),
          strokeColor: '#0000FF',
          strokeOpacity: 0.8,
          strokeWeight: 2,
          fillColor: '#0000FF',
          fillOpacity: 0.35,
          map: map
        });

        const infoWindow = new google.maps.InfoWindow({
          content: `
            <div>
              <h6>${geofence.name}</h6>
              <p>Type: Polygon</p>
              <p>Points: ${geofence.polygon_coords.length}</p>
            </div>
          `
        });

        polygon.addListener('click', () => {
          infoWindow.open(map, polygon);
        });
      }
    });
  };

  const renderTouristLocations = () => {
    if (!map) return;

    touristLocations.forEach(location => {
      const marker = new google.maps.Marker({
        position: {
          lat: location.latitude,
          lng: location.longitude
        },
        map: map,
        title: `Tourist: ${location.tourist_id}`,
        icon: {
          url: 'https://maps.google.com/mapfiles/ms/icons/blue-dot.png'
        }
      });

      const infoWindow = new google.maps.InfoWindow({
        content: `
          <div>
            <h6>Tourist Location</h6>
            <p>ID: ${location.tourist_id}</p>
            <p>Time: ${new Date(location.timestamp).toLocaleString()}</p>
            <p>Accuracy: ${location.accuracy ? location.accuracy + 'm' : 'N/A'}</p>
          </div>
        `
      });

      marker.addListener('click', () => {
        infoWindow.open(map, marker);
      });
    });
  };

  const centerMapOnLocation = () => {
    if (navigator.geolocation && map) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const pos = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          map.setCenter(pos);
          map.setZoom(15);
        },
        (error) => {
          console.error('Error getting location:', error);
        }
      );
    }
  };

  if (error) {
    return (
      <Alert variant="danger">
        <Alert.Heading>Error</Alert.Heading>
        <p>{error}</p>
      </Alert>
    );
  }

  return (
    <div>
      <Row>
        <Col md={8}>
          <Card>
            <Card.Header className="d-flex justify-content-between align-items-center">
              <h5 className="mb-0">Geofencing Map</h5>
              <Button variant="primary" size="sm" onClick={centerMapOnLocation}>
                📍 My Location
              </Button>
            </Card.Header>
            <Card.Body>
              {loading && (
                <div className="text-center p-4">
                  <div className="spinner-border" role="status">
                    <span className="visually-hidden">Loading...</span>
                  </div>
                  <p className="mt-2">Loading map...</p>
                </div>
              )}
              {/* Always rendered, so mapRef points to a real element when the map is created */}
              <div ref={mapRef} className="map-container"></div>
            </Card.Body>
          </Card>
        </Col>
        <Col md={4}>
          <Card>
            <Card.Header>
              <h6 className="mb-0">Statistics</h6>
            </Card.Header>
            <Card.Body>
              <div className="mb-3">
                <strong>Active Geofences:</strong> {geofences.length}
              </div>
              <div className="mb-3">
                <strong>Recent Locations:</strong> {touristLocations.length}
              </div>
              <div className="mb-3">
                <small className="text-muted">
                  Red circles = Circular geofences<br/>
                  Blue polygons = Polygon geofences<br/>
                  Blue dots = Tourist locations
                </small>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default MapView;
