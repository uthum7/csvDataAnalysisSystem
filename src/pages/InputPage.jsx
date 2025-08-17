import { useState, useEffect, useRef } from "react";
import { useUserData } from "../data/useUserData";
import { useNavigate } from "react-router-dom";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

function InputPage() {
  const [form, setForm] = useState({
    name: "",
    age: "",
    region: "",
    gender: "Female",
    status: "Average",
    comment: "",
    lat: "",
    lng: ""
  });
  const { addData } = useUserData();
  const navigate = useNavigate();

  const mapRef = useRef(null);
  const markerRef = useRef(null);

  useEffect(() => {
    if (mapRef.current) return; 

    mapRef.current = L.map("inputMap").setView([7.8731, 80.7718], 7);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "© OpenStreetMap contributors"
    }).addTo(mapRef.current);

    const map = mapRef.current;
    
    const updateMarkerAndForm = (lat, lng) => {
      setForm((prevForm) => ({
        ...prevForm,
        lat: lat.toFixed(6),
        lng: lng.toFixed(6)
      }));

      if (markerRef.current) {
          markerRef.current.setLatLng([lat, lng]);
      } else {
          markerRef.current = L.marker([lat, lng]).addTo(map);
      }
       map.panTo([lat, lng]);
    };

    map.on("click", (e) => {
      const { lat, lng } = e.latlng;
      updateMarkerAndForm(lat, lng);
    });
    
    return () => {
      map.off("click");
    };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    
    if ((name === 'lat' || name === 'lng') && mapRef.current) {
        const lat = name === 'lat' ? parseFloat(value) : parseFloat(form.lat);
        const lng = name === 'lng' ? parseFloat(value) : parseFloat(form.lng);

        if (!isNaN(lat) && !isNaN(lng)) {
            if (markerRef.current) {
                markerRef.current.setLatLng([lat, lng]);
            } else {
                markerRef.current = L.marker([lat, lng]).addTo(mapRef.current);
            }
            mapRef.current.panTo([lat, lng]);
        }
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const lat = parseFloat(form.lat);
    const lng = parseFloat(form.lng);

    if (isNaN(lat) || isNaN(lng)) {
      alert("Please enter valid latitude and longitude, or click on the map.");
      return;
    }
    
    const newEntry = { ...form, lat, lng };
    addData(newEntry);
    setForm({ name: "", age: "", region: "", gender: "Female", status: "Average", comment: "", lat: "", lng: "" });
    navigate("/analysis");
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-xl mx-auto p-6 bg-white shadow rounded space-y-4 mt-10">
      <h2 className="text-xl font-semibold">Submit Feedback</h2>
      <p className="text-sm text-gray-600">Click on the map to select a location or enter coordinates manually.</p>
      
      <div id="inputMap" className="h-64 w-full rounded shadow" />

      <div className="flex space-x-4">
        <input name="lat" type="number" step="any" placeholder="Latitude" value={form.lat} onChange={handleChange} className="w-full border border-gray-300 p-2 rounded" required />
        <input name="lng" type="number" step="any" placeholder="Longitude" value={form.lng} onChange={handleChange} className="w-full border border-gray-300 p-2 rounded" required />
      </div>

      <input name="name" placeholder="Name" value={form.name} onChange={handleChange} className="w-full border border-gray-300 p-2 rounded" required />
      <input name="age" type="number" placeholder="Age" value={form.age} onChange={handleChange} className="w-full border border-gray-300 p-2 rounded" required />
      <input name="region" placeholder="Region" value={form.region} onChange={handleChange} className="w-full border border-gray-300 p-2 rounded" required />
      
      <select name="gender" value={form.gender} onChange={handleChange} className="w-full border border-gray-300 p-2 rounded" required>
        <option value="Female">Female</option>
        <option value="Male">Male</option>
        <option value="Other">Other</option>
        <option value="Prefer not to say">Prefer not to say</option>
      </select>

      <select name="status" value={form.status} onChange={handleChange} className="w-full border border-gray-300 p-2 rounded" required>
        <option value="Very Good">Very Good</option>
        <option value="Good">Good</option>
        <option value="Average">Average</option>
        <option value="Bad">Bad</option>
        <option value="Very Bad">Very Bad</option>
      </select>
      
      <textarea name="comment" placeholder="Comment" value={form.comment} onChange={handleChange} className="w-full border border-gray-300 p-2 rounded" required />
      
      <button type="submit" className="w-full bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">Submit</button>
    </form>
  );
}

export default InputPage;