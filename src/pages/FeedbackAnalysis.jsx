import { useEffect, useRef } from "react";
import { useUserData } from "../data/useUserData";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
} from "chart.js";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const statusToValue = (status) => {
  if (!status) return 0;
  switch (status.toLowerCase()) {
    case 'very good': return 2;
    case 'good': return 1;
    case 'average': return 0;
    case 'bad': return -1;
    case 'very bad': return -2;
    default: return 0;
  }
};

const getStatusColor = (average) => {
  if (average > 1.25) return '#16a34a';
  if (average > 0.5) return '#84cc16';
  if (average > -0.5) return '#f97316';
  if (average > -1.25) return '#ef4444';
  return '#b91c1c';
};

/**
 * **FIXED CSV PARSER**
 * This function robustly parses a CSV string. It handles quoted fields,
 * which prevents errors when commas appear within the data (e.g., in comments).
 * @param {string} csvText The raw text content of a CSV file.
 * @returns {Array<Object> | null} An array of data objects or null if parsing fails.
 */
const parseCSV = (csvText) => {
    try {
        const lines = csvText.trim().split(/\r?\n/);
        if (lines.length < 2) {
            alert("CSV must have a header and at least one data row.");
            return null;
        }

        const headerLine = lines.shift();
        const headers = headerLine.split(',').map(h => {
            const normalized = h.trim().toLowerCase().replace(/"/g, '');
            if (normalized === 'latitude') return 'lat';
            if (normalized === 'longitude') return 'lng';
            return normalized;
        });

        const requiredHeaders = ['lat', 'lng', 'status'];
        if (!requiredHeaders.every(rh => headers.includes(rh))) {
            alert(`CSV is missing required headers: ${requiredHeaders.join(', ')}. Please include them.`);
            return null;
        }
        
        const splitCsvLine = (text) => {
            const result = [];
            let start = 0;
            let inQuote = false;
            for (let i = 0; i < text.length; i++) {
                if (text[i] === '"') {
                    inQuote = !inQuote;
                } else if (text[i] === ',' && !inQuote) {
                    result.push(text.substring(start, i));
                    start = i + 1;
                }
            }
            result.push(text.substring(start));
            return result.map(v => v.trim().replace(/^"|"$/g, ''));
        };

        const parsedData = lines.map(line => {
            if (!line.trim()) return null;
            const values = splitCsvLine(line);
            const entry = {};
            headers.forEach((header, index) => {
                if (values[index] !== undefined) {
                    entry[header] = values[index];
                }
            });
            return entry;
        }).filter(Boolean);

        return parsedData;

    } catch (error) {
        console.error("An error occurred while parsing the CSV:", error);
        alert("An error occurred while parsing the CSV. Check the console for details.");
        return null;
    }
};

function FeedbackAnalysis() {
  const { data, clearData, loadData } = useUserData();
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);
  const fileInputRef = useRef(null);

  const handleFileUpload = (event) => {
      const file = event.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (e) => {
          const text = e.target.result;
          const parsedData = parseCSV(text);
          if (parsedData) {
              loadData(parsedData);
              alert(`${parsedData.length} records loaded successfully from the CSV file!`);
          }
          event.target.value = null;
      };
      reader.onerror = () => {
          alert("Error reading file.");
          event.target.value = null;
      };
      reader.readAsText(file);
  };

  const handleClearData = () => {
    if (window.confirm("Are you sure you want to delete all feedback data? This action cannot be undone.")) {
      clearData();
    }
  };
  
  useEffect(() => {
    if (!mapRef.current) {
      mapRef.current = L.map("analysisMap").setView([7.8731, 80.7718], 7);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap contributors"
      }).addTo(mapRef.current);
      layerGroupRef.current = L.layerGroup().addTo(mapRef.current);
    }

    const locationStatus = data.reduce((acc, item) => {
      const lat = parseFloat(item.lat);
      const lng = parseFloat(item.lng);
      if (isNaN(lat) || isNaN(lng)) return acc;

      const locationKey = `${lat.toFixed(2)}_${lng.toFixed(2)}`;
      if (!acc[locationKey]) {
        acc[locationKey] = { lat, lng, statuses: [], comments: [], count: 0 };
      }
      
      acc[locationKey].statuses.push(statusToValue(item.status));
      acc[locationKey].comments.push(`(${item.status}) ${item.comment || ''}`);
      acc[locationKey].count += 1;
      return acc;
    }, {});

    layerGroupRef.current.clearLayers();

    Object.values(locationStatus).forEach(loc => {
      const sum = loc.statuses.reduce((a, b) => a + b, 0);
      const averageStatus = loc.count > 0 ? sum / loc.count : 0;
      const color = getStatusColor(averageStatus);
      const radius = 6 + Math.log(loc.count) * 2;

      const marker = L.circleMarker([loc.lat, loc.lng], {
        radius, color: 'white', weight: 2, fillColor: color, fillOpacity: 0.9
      }).addTo(layerGroupRef.current);

      marker.bindPopup(
        `<b>Location Details</b><br>
         Entries: ${loc.count}<br>
         Avg. Sentiment Score: ${averageStatus.toFixed(2)}<hr>
         <b>Comments:</b><br>
         - ${loc.comments.join('<br>- ')}`
      );
    });
  }, [data]);

  const statusOrder = ['Very Good', 'Good', 'Average', 'Bad', 'Very Bad'];
  const statusCounts = data.reduce((acc, user) => {
    const status = user.status || "Average";
    acc[status] = (acc[status] || 0) + 1;
    return acc;
  }, { 'Very Good': 0, 'Good': 0, 'Average': 0, 'Bad': 0, 'Very Bad': 0 });

  const chartData = {
    labels: statusOrder,
    datasets: [{
      label: 'Overall Feedback Status Count',
      data: statusOrder.map(status => statusCounts[status]),
      backgroundColor: statusOrder.map(status => getStatusColor(statusToValue(status))),
      borderWidth: 1,
    }]
  };
  
  const downloadCSV = () => {
    const headers = ["Name", "Age", "Region", "Gender", "Latitude", "Longitude", "Status", "Comment"];
    const rows = data.map((f) => [
      f.name, f.age, f.region, f.gender, f.lat, f.lng, f.status, f.comment
    ].map(val => `"${String(val || '').replace(/"/g, '""')}"`));

    const csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "feedback_data.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <h2 className="text-2xl font-semibold">Feedback Analysis by Location</h2>
        <div className="flex flex-wrap space-x-2">
            <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept=".csv" style={{ display: 'none' }} />
            <button onClick={() => fileInputRef.current.click()} className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
                Upload CSV
            </button>
            <button onClick={downloadCSV} className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">
                Download CSV
            </button>
            <button onClick={handleClearData} className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700">
                Clear All Data
            </button>
        </div>
      </div>

      <div id="analysisMap" className="h-96 rounded shadow" />
      
      <div className="max-w-4xl mx-auto my-6 p-4 border rounded-lg shadow">
         <h3 className="text-lg font-semibold text-center mb-4">Overall Sentiment Distribution</h3>
         <Bar data={chartData} options={{ responsive: true, plugins: { legend: { display: false } } }} />
      </div>

      <div className="overflow-x-auto">
         <h3 className="text-lg font-semibold mb-4">Individual Feedback Records</h3>
        <table className="min-w-full bg-white border rounded shadow">
          <thead className="bg-gray-200">
            <tr>
              {["Name", "Age", "Region", "Gender", "Location", "Status", "Comment"].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {data.length > 0 ? (
                data.map((f, i) => (
                  <tr key={i} className="border-t hover:bg-gray-50">
                    <td className="px-4 py-3 whitespace-nowrap">{f.name}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{f.age}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{f.region}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{f.gender}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{!isNaN(parseFloat(f.lat)) ? `${parseFloat(f.lat).toFixed(4)}, ${parseFloat(f.lng).toFixed(4)}` : 'N/A'}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{f.status}</td>
                    <td className="px-4 py-3 break-words" style={{minWidth: "200px"}}>{f.comment}</td>
                  </tr>
                ))
            ) : (
                <tr>
                    <td colSpan="7" className="text-center py-10 text-gray-500">No feedback data available. Upload a CSV or submit new data to begin.</td>
                </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default FeedbackAnalysis;