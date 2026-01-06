import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./index.css";
import CONFIG from "./config";

export default function MushroomDashboard() {
    const [rooms, setRooms] = useState([]);
    const navigate = useNavigate();

    useEffect(() => {
    // Fetch room data from backend
    const fetchRooms = async () => {
      try {
        const response = await fetch(`${CONFIG.BASE_IP}/api/rooms`);
        const data = await response.json();
        setRooms(data);
      } catch (error) {
        console.error("Error fetching rooms:", error);
      }
    };

    fetchRooms();
  }, []);

  const handleCardClick = (room) => {
    navigate("/rooms", { state: { room } }); // ✅ send room data to next page
  };

  return (
    <div className="mushroom-dashboard">
      {/* Header */}
      <header className="mush-header">
        <h1>🍄 Mushroom Environment Dashboard</h1>
      </header>

      <div className="mushroom-cards-container">
        {rooms.map((room, index) => (
          <div key={index} className="mushroom-card" onClick={() => handleCardClick(room)} style={{ cursor: "pointer" }}>
            <div className="mushroom-cap">
              <h2>{room.room}</h2>
              <div className="cap-spots"></div>
            </div>
            <div className="mushroom-stem">
              <p>🌡️ Temp: <strong>{room.temp}°C</strong></p>
              <p>💧 Hum: <strong>{room.hum}%</strong></p>
              <p>🌿 CO₂: <strong>{room.co2} ppm</strong></p>
              <p>🍄 Type: <strong>{room.type}</strong></p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}