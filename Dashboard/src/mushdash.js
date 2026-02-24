import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "./index.css";
import CONFIG from "./config";

export default function MushroomDashboard() {
  const location = useLocation();
  const navigate = useNavigate();
  const stateRooms = Array.isArray(location.state?.rooms)
    ? location.state.rooms
    : null;
  const gatewayImei =
    location.state?.gatewayImei || localStorage.getItem("selectedGatewayImei") || "";

  const [rooms, setRooms] = useState(stateRooms || []);

  useEffect(() => {
    if (stateRooms) {
      setRooms(stateRooms);
      return;
    }

    const fetchRooms = async () => {
      try {
        if (!gatewayImei) {
          setRooms([]);
          return;
        }

        const response = await fetch(`${CONFIG.BASE_IP}/api/rooms/by-gateway`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ imei: gatewayImei }),
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data?.message || "Failed to fetch gateway rooms");
        }

        setRooms(Array.isArray(data?.rooms) ? data.rooms : []);
      } catch (error) {
        console.error("Error fetching rooms:", error);
      }
    };

    fetchRooms();
  }, [stateRooms, gatewayImei]);

  const handleCardClick = (room) => {
    navigate("/rooms", { state: { room } });
  };

  const getCardWidthVw = (count) => {
    if (count <= 1) return 50;
    if (count === 2) return 30;
    return Math.max(10, Math.min(28, 90 / count));
  };

  const cardWidthVw = getCardWidthVw(rooms.length);

  return (
    <div className="mushroom-dashboard">
      <div
        className="mushroom-cards-container"
        style={{ "--mush-card-width": `${cardWidthVw}vw` }}
      >
        {rooms.map((room, index) => (
          <div
            key={index}
            className="mushroom-card"
            onClick={() => handleCardClick(room)}
            style={{ cursor: "pointer" }}
          >
            <div className="mushroom-cap">
              <h2>{room.room}</h2>
              <div className="cap-spots"></div>
            </div>
            <div className="mushroom-stem">
              <p>Temp: <strong>{room.temp}C</strong></p>
              <p>Hum: <strong>{room.hum}%</strong></p>
              <p>CO2: <strong>{room.co2} ppm</strong></p>
              <p>Type: <strong>{room.type}</strong></p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}