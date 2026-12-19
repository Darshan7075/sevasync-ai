'use client';

import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix for default marker icons in Leaflet with Next.js
const redIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const blueIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

export default function Map({ requests = [], donors = [] }) {
  const center = [21.1702, 72.8311]; // Surat

  return (
    <MapContainer center={center} zoom={12} className="h-full w-full">
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      {requests.map((req) => req.latitude && (
        <Marker key={req.id} position={[req.latitude, req.longitude]} icon={redIcon}>
          <Popup>
            <div className="font-bold">{req.blood_group} Required</div>
            <div>{req.hospital_name}</div>
          </Popup>
        </Marker>
      ))}
      {donors.map((donor) => donor.latitude && (
        <Marker key={donor.id} position={[donor.latitude, donor.longitude]} icon={blueIcon}>
          <Popup>
             <div className="font-bold">{donor.name}</div>
             <div>Donor ({donor.blood_group})</div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
