import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Geofence API calls
export const getGeofences = () => api.get('/geofences');
export const createGeofence = (geofenceData) => api.post('/geofences', geofenceData);
export const deleteGeofence = (id) => api.delete(`/geofences/${id}`);

// Location and event API calls
export const checkLocation = (locationData) => api.post('/location/check', locationData);
export const getEvents = () => api.get('/events');
export const getTouristLocations = () => api.get('/tourists');

// Config API call
export const getConfig = () => api.get('/config');

export default api;
