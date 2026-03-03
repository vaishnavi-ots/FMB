import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "./index.css";
import CONFIG from "./config";

export default function MushroomDashboard() {
  const location = useLocation();
  const navigate = useNavigate();
  const stateSensors = Array.isArray(location.state?.sensors)
    ? location.state.sensors
    : null;
  const gatewayImei =
    location.state?.gatewayImei || localStorage.getItem("selectedGatewayImei") || "";

  const [sensors, setSensors] = useState(stateSensors || []);

  useEffect(() => {
    if (stateSensors) {
      setSensors(stateSensors);
      return;
    }

    const fetchSensors = async () => {
      try {
        if (!gatewayImei) {
          setSensors([]);
          return;
        }

        const response = await fetch(`${CONFIG.BASE_IP}/api/sensors/by-gateway`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ imei: gatewayImei }),
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data?.message || "Failed to fetch gateway sensors");
        }

        setSensors(Array.isArray(data?.sensors) ? data.sensors : []);
      } catch (error) {
        console.error("Error fetching sensors:", error);
      }
    };

    fetchSensors();
  }, [stateSensors, gatewayImei]);

  const handleCardClick = (sensor) => {
    navigate("/sensors", { state: { sensor } });
  };

  const getCardWidthVw = (count) => {
    if (count <= 1) return 50;
    if (count === 2) return 30;
    return Math.max(10, Math.min(28, 90 / count));
  };

  const cardWidthVw = getCardWidthVw(sensors.length);

  return (
    <div className="mushroom-dashboard">
      <div
        className="mushroom-cards-container"
        style={{ "--mush-card-width": `${cardWidthVw}vw` }}
      >
        {sensors.map((sensor, index) => (
          <div
            key={index}
            className="mushroom-card"
            onClick={() => handleCardClick(sensor)}
            style={{ cursor: "pointer" }}
          >
            <div className="mushroom-cap">
              <h2>{sensor.sensor}</h2>
              <div className="cap-spots"></div>
            </div>
            <div className="mushroom-stem">
              <p>Temp: <strong>{sensor.temp}C</strong></p>
              <p>Hum: <strong>{sensor.hum}%</strong></p>
              <p>CO2: <strong>{sensor.co2} ppm</strong></p>
              <p>Type: <strong>{sensor.type}</strong></p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
