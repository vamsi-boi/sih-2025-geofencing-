# Geofencing App - SIH 2025

A geofencing application for tracking tourist locations and managing geofences. Data is stored locally in SQLite, but the map itself needs an internet connection for Google Maps. This app allows you to create virtual boundaries and monitor when tourists enter or exit these areas.

## Features

- 🗺️ **Interactive Map View** - Visualize geofences and tourist locations on Google Maps
- 🎯 **Geofence Management** - Create, view, and delete circular and polygon geofences
- 📍 **Real-time Location Tracking** - Track tourist locations and detect geofence events
- 📊 **Event Logging** - Monitor enter/exit events with detailed timestamps
- 💾 **Local Database** - SQLite database for storing all data locally
- 🔄 **Real-time Updates** - Live tracking and event detection

## Technology Stack

### Backend
- **Flask** - Python web framework
- **SQLAlchemy** - Database ORM
- **Geopy** - Geospatial calculations
- **SQLite** - Local database

### Frontend
- **React** - User interface framework
- **Google Maps API** - Interactive mapping
- **Bootstrap** - UI components
- **Axios** - HTTP client

## Installation & Setup

### Prerequisites
- Python 3.7+
- Node.js 14+
- npm or yarn

### Backend Setup

1. **Install Python dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

2. **Add your Google Maps API key:**
   ```bash
   cp .env.example .env
   ```
   Then open `.env` and set `GOOGLE_MAPS_API_KEY` to your own key. The `.env` file is ignored by git, so the key is never committed.

3. **Run the Flask server:**
   ```bash
   python app.py
   ```
   The backend will be available at `http://localhost:5000`

### Frontend Setup

1. **Install Node.js dependencies:**
   ```bash
   npm install
   ```

2. **Start the React development server:**
   ```bash
   npm start
   ```
   The frontend will be available at `http://localhost:3000`

## Usage

### 1. Map View
- View all active geofences on the map
- See recent tourist locations
- Click on geofences or locations for details
- Use "My Location" button to center map on your position

### 2. Manage Geofences
- Create new circular geofences from the form (polygon geofences can be created through the API; the form doesn't yet have a way to enter polygon points)
- Set center coordinates and radius
- Use "Use My Location" to get current coordinates
- View and delete existing geofences

### 3. Location Tracker
- Start/stop real-time location tracking
- Set custom user ID for tracking
- View current location and accuracy
- See geofence events in real-time

### 4. Event Log
- Monitor all geofence enter/exit events
- View event statistics
- See recent activity feed
- Track unique users and geofences

## API Endpoints

### Geofences
- `GET /api/geofences` - Get all active geofences
- `POST /api/geofences` - Create new geofence
- `DELETE /api/geofences/{id}` - Delete geofence

### Location & Events
- `POST /api/location/check` - Check location against geofences
- `GET /api/events` - Get all geofence events
- `GET /api/tourists` - Get recent tourist locations

### Configuration
- `GET /api/config` - Get app configuration (including Google Maps API key)

## Database Schema

### Geofence Table
- `id` - Primary key
- `name` - Geofence name
- `center_lat` - Center latitude
- `center_lng` - Center longitude
- `radius` - Radius in meters (for circles)
- `geofence_type` - 'circle' or 'polygon'
- `polygon_coords` - JSON coordinates (for polygons)
- `created_at` - Creation timestamp
- `is_active` - Active status

### GeofenceEvent Table
- `id` - Primary key
- `geofence_id` - Foreign key to geofence
- `user_id` - User identifier
- `event_type` - 'enter' or 'exit'
- `latitude` - Event latitude
- `longitude` - Event longitude
- `timestamp` - Event timestamp

### TouristLocation Table
- `id` - Primary key
- `tourist_id` - Tourist identifier
- `latitude` - Location latitude
- `longitude` - Location longitude
- `timestamp` - Location timestamp
- `accuracy` - Location accuracy in meters

## Geofencing Logic

### Circle Geofences
- Uses geodesic distance calculation
- Point is inside if distance ≤ radius

### Polygon Geofences
- Uses ray casting algorithm
- Point is inside if ray intersects odd number of polygon edges

## Configuration

The app uses the Google Maps API key provided in the code. Make sure to:
1. Enable the Maps JavaScript API in Google Cloud Console
2. Restrict the API key to your domain for security
3. Update the API key in `app.py` if needed

## Development

### Project Structure
```
sih-2025-geofencing-/
├── .env.example          # Template for environment variables
├── app.py                 # Flask backend
├── requirements.txt       # Python dependencies
├── package.json          # Node.js dependencies
├── public/
│   └── index.html        # HTML template
└── src/
    ├── App.js            # Main React component
    ├── index.js          # React entry point
    ├── index.css         # Global styles
    ├── services/
    │   └── api.js        # API service functions
    └── components/
        ├── MapView.js    # Map visualization
        ├── GeofenceManager.js  # Geofence CRUD
        ├── EventLog.js   # Event monitoring
        └── LocationTracker.js  # Location tracking
```

### Adding New Features
1. Backend: Add new routes in `app.py`
2. Frontend: Create new components in `src/components/`
3. API: Add service functions in `src/services/api.js`

## Troubleshooting

### Common Issues

1. **Google Maps not loading**
   - Check API key validity
   - Ensure Maps JavaScript API is enabled
   - Check browser console for errors

2. **Location tracking not working**
   - Ensure HTTPS or localhost
   - Check browser permissions
   - Verify geolocation API support

3. **Database errors**
   - Check SQLite file permissions
   - Ensure Flask app has write access
   - Restart the Flask server

### Performance Tips
- Limit location history to recent entries
- Use appropriate geofence sizes
- Monitor database size for large deployments
- Consider indexing for high-volume data

## License

This project is created for SIH 2025 competition purposes.

## Support

For issues or questions, please check the troubleshooting section or review the code documentation.
