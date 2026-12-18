from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from geopy.distance import geodesic
import json
import os
from datetime import datetime
import math
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
CORS(app)

# Database configuration
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///geofencing.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
db = SQLAlchemy(app)




# Google Maps API key is read from the environment (see .env.example)
GOOGLE_MAPS_API_KEY = os.environ.get("GOOGLE_MAPS_API_KEY", "")

# Database Models
class Geofence(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    center_lat = db.Column(db.Float, nullable=False)
    center_lng = db.Column(db.Float, nullable=False)
    radius = db.Column(db.Float, nullable=False)  # in meters
    geofence_type = db.Column(db.String(50), nullable=False)  # 'circle', 'polygon'
    polygon_coords = db.Column(db.Text)  # JSON string for polygon coordinates
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    is_active = db.Column(db.Boolean, default=True)

class GeofenceEvent(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    geofence_id = db.Column(db.Integer, db.ForeignKey('geofence.id'), nullable=False)
    user_id = db.Column(db.String(100), nullable=False)
    event_type = db.Column(db.String(20), nullable=False)  # 'enter', 'exit'
    latitude = db.Column(db.Float, nullable=False)
    longitude = db.Column(db.Float, nullable=False)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)

class TouristLocation(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    tourist_id = db.Column(db.String(100), nullable=False)
    latitude = db.Column(db.Float, nullable=False)
    longitude = db.Column(db.Float, nullable=False)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    accuracy = db.Column(db.Float)

# Geofencing Logic
def point_in_circle(point_lat, point_lng, center_lat, center_lng, radius_meters):
    """Check if a point is within a circular geofence"""
    distance = geodesic((point_lat, point_lng), (center_lat, center_lng)).meters
    return distance <= radius_meters

def point_in_polygon(point_lat, point_lng, polygon_coords):
    """Check if a point is within a polygon geofence using ray casting algorithm"""
    x, y = point_lng, point_lat
    n = len(polygon_coords)
    inside = False
    
    p1x, p1y = polygon_coords[0]
    for i in range(1, n + 1):
        p2x, p2y = polygon_coords[i % n]
        if y > min(p1y, p2y):
            if y <= max(p1y, p2y):
                if x <= max(p1x, p2x):
                    if p1y != p2y:
                        xinters = (y - p1y) * (p2x - p1x) / (p2y - p1y) + p1x
                    if p1x == p2x or x <= xinters:
                        inside = not inside
        p1x, p1y = p2x, p2y
    
    return inside

def check_geofence_status(lat, lng, geofence):
    """Check if a point is inside a geofence"""
    if geofence.geofence_type == 'circle':
        return point_in_circle(lat, lng, geofence.center_lat, geofence.center_lng, geofence.radius)
    elif geofence.geofence_type == 'polygon':
        if geofence.polygon_coords:
            points = json.loads(geofence.polygon_coords)
            # The map sends points as {"lat": ..., "lng": ...}, but ray casting
            # needs (x, y) pairs, which are (lng, lat)
            polygon_coords = [(p['lng'], p['lat']) if isinstance(p, dict) else tuple(p) for p in points]
            return point_in_polygon(lat, lng, polygon_coords)
    return False

# API Routes
@app.route('/api/geofences', methods=['GET'])
def get_geofences():
    """Get all active geofences"""
    geofences = Geofence.query.filter_by(is_active=True).all()
    result = []
    for fence in geofences:
        fence_data = {
            'id': fence.id,
            'name': fence.name,
            'center_lat': fence.center_lat,
            'center_lng': fence.center_lng,
            'radius': fence.radius,
            'geofence_type': fence.geofence_type,
            'polygon_coords': json.loads(fence.polygon_coords) if fence.polygon_coords else None,
            'created_at': fence.created_at.isoformat()
        }
        result.append(fence_data)
    return jsonify(result)

@app.route('/api/geofences', methods=['POST'])
def create_geofence():
    """Create a new geofence"""
    data = request.json
    
    geofence = Geofence(
        name=data['name'],
        center_lat=data['center_lat'],
        center_lng=data['center_lng'],
        radius=data.get('radius', 100),
        geofence_type=data.get('geofence_type', 'circle'),
        polygon_coords=json.dumps(data.get('polygon_coords')) if data.get('polygon_coords') else None
    )
    
    db.session.add(geofence)
    db.session.commit()
    
    return jsonify({
        'id': geofence.id,
        'message': 'Geofence created successfully'
    }), 201

@app.route('/api/geofences/<int:geofence_id>', methods=['DELETE'])
def delete_geofence(geofence_id):
    """Delete a geofence"""
    geofence = Geofence.query.get_or_404(geofence_id)
    geofence.is_active = False
    db.session.commit()
    return jsonify({'message': 'Geofence deleted successfully'})

@app.route('/api/location/check', methods=['POST'])
def check_location():
    """Check if a location is within any geofences and log events"""
    data = request.json
    lat = data['latitude']
    lng = data['longitude']
    user_id = data.get('user_id', 'anonymous')
    
    # Store the location
    location = TouristLocation(
        tourist_id=user_id,
        latitude=lat,
        longitude=lng,
        accuracy=data.get('accuracy')
    )
    db.session.add(location)
    
    # Check against all active geofences
    geofences = Geofence.query.filter_by(is_active=True).all()
    events = []
    
    for geofence in geofences:
        is_inside = check_geofence_status(lat, lng, geofence)
        
        # Check if this is a new event (enter/exit)
        last_event = GeofenceEvent.query.filter_by(
            geofence_id=geofence.id,
            user_id=user_id
        ).order_by(GeofenceEvent.timestamp.desc()).first()
        
        if last_event is None and is_inside:
            # First time entering
            event_type = 'enter'
        elif last_event and last_event.event_type == 'enter' and not is_inside:
            # Exiting
            event_type = 'exit'
        elif last_event and last_event.event_type == 'exit' and is_inside:
            # Re-entering
            event_type = 'enter'
        else:
            # No state change
            continue
        
        # Create event
        event = GeofenceEvent(
            geofence_id=geofence.id,
            user_id=user_id,
            event_type=event_type,
            latitude=lat,
            longitude=lng,
            # Set now: the column default is only applied when the row is saved,
            # and the timestamp is read below before the commit
            timestamp=datetime.utcnow()
        )
        db.session.add(event)
        events.append({
            'geofence_name': geofence.name,
            'event_type': event_type,
            'timestamp': event.timestamp.isoformat()
        })
    
    db.session.commit()
    
    return jsonify({
        'events': events,
        'location_logged': True
    })

@app.route('/api/events', methods=['GET'])
def get_events():
    """Get all geofence events"""
    events = GeofenceEvent.query.order_by(GeofenceEvent.timestamp.desc()).limit(100).all()
    result = []
    for event in events:
        geofence = Geofence.query.get(event.geofence_id)
        event_data = {
            'id': event.id,
            'geofence_name': geofence.name if geofence else 'Unknown',
            'user_id': event.user_id,
            'event_type': event.event_type,
            'latitude': event.latitude,
            'longitude': event.longitude,
            'timestamp': event.timestamp.isoformat()
        }
        result.append(event_data)
    return jsonify(result)

@app.route('/api/tourists', methods=['GET'])
def get_tourist_locations():
    """Get recent tourist locations"""
    locations = TouristLocation.query.order_by(TouristLocation.timestamp.desc()).limit(50).all()
    result = []
    for location in locations:
        location_data = {
            'id': location.id,
            'tourist_id': location.tourist_id,
            'latitude': location.latitude,
            'longitude': location.longitude,
            'timestamp': location.timestamp.isoformat(),
            'accuracy': location.accuracy
        }
        result.append(location_data)
    return jsonify(result)

@app.route('/api/config', methods=['GET'])
def get_config():
    """Get app configuration including Google Maps API key"""
    return jsonify({
        'google_maps_api_key': GOOGLE_MAPS_API_KEY
    })

# Initialize database
with app.app_context():
    db.create_all()

if __name__ == '__main__':
    app.run(debug=os.environ.get('FLASK_DEBUG', '0') == '1', host='0.0.0.0', port=5000)
