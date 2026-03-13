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

  const normalizeSensor = (sensor) => {
    const normalized = { ...(sensor || {}) };
    normalized.sensor = sensor?.sensor || sensor?.name || "Unknown Room";
    normalized.temp = sensor?.temp ?? sensor?.temperature ?? normalized.temp ?? "";
    normalized.hum = sensor?.hum ?? sensor?.humidity ?? normalized.hum ?? "";
    normalized.co2 = sensor?.co2 ?? sensor?.CO2 ?? normalized.co2 ?? "";
    normalized.type = sensor?.type ?? normalized.type ?? "";
    return normalized;
  };

  const [sensors, setSensors] = useState(
    Array.isArray(stateSensors) ? stateSensors.map(normalizeSensor) : []
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [contextMenu, setContextMenu] = useState({ visible: false, x: 0, y: 0, index: -1 });
  const [editingIndex, setEditingIndex] = useState(-1);
  const [editingName, setEditingName] = useState("");

  useEffect(() => {
    console.log("MushroomDashboard effect: stateSensors present?", !!stateSensors);
    console.log("MushroomDashboard effect: gatewayImei", gatewayImei);
    if (stateSensors) {
      // console.log("MushroomDashboard effect: using state sensors, skipping fetch");
      setSensors(Array.isArray(stateSensors) ? stateSensors.map(normalizeSensor) : []);
    }

    const fetchSensors = async () => {
      try {
        if (!gatewayImei) {
          console.log("MushroomDashboard fetchSensors: missing gatewayImei, skipping fetch");
          setSensors([]);
          return;
        }

        const response = await fetch(`${CONFIG.BASE_IP}/api/sensors/by-gateway`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ imei: gatewayImei }),
        });
        const data = await response.json();
        console.log("Sensors by gateway response:", data);

        if (!response.ok) {
          throw new Error(data?.message || "Failed to fetch gateway sensors");
        }

        if (data?.success) {
          setErrorMessage("");
          setSensors(
            Array.isArray(data?.sensors) ? data.sensors.map(normalizeSensor) : []
          );
        } else {
          setSensors([]);
          setErrorMessage(data?.message || "Failed to fetch gateway sensors");
        }
      } catch (error) {
        console.error("Error fetching sensors:", error);
        setSensors([]);
        setErrorMessage(error?.message || "Failed to fetch gateway sensors");
      }
    };

    fetchSensors();
  }, [stateSensors, gatewayImei]);

  useEffect(() => {
    const closeContextMenu = () => {
      setContextMenu((prev) => (prev.visible ? { ...prev, visible: false } : prev));
    };
    window.addEventListener("click", closeContextMenu);
    return () => window.removeEventListener("click", closeContextMenu);
  }, []);

  const handleCardClick = (sensor) => {
    if (editingIndex !== -1) return;
    navigate("/sensors", { state: { sensor } });
  };

  const handleRoomRightClick = (event, index) => {
    event.preventDefault();
    event.stopPropagation();
    setContextMenu({
      visible: true,
      x: event.clientX,
      y: event.clientY,
      index,
    });
  };

  const startRename = (index) => {
    const currentName = sensors[index]?.sensor || "";
    setEditingIndex(index);
    setEditingName(currentName);
    setContextMenu({ visible: false, x: 0, y: 0, index: -1 });
  };

  const handleRenameSave = async () => {
    if (editingIndex < 0 || !sensors[editingIndex]) return;
    const oldSensorName = sensors[editingIndex].sensor;
    const newSensorName = editingName.trim();

    if (!newSensorName) {
      alert("Room name cannot be empty");
      return;
    }

    if (newSensorName === oldSensorName) {
      setEditingIndex(-1);
      setEditingName("");
      return;
    }

    try {
      const response = await fetch(`${CONFIG.BASE_IP}/api/sensors/rename`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gatewayImei,
          gateway: { imei: gatewayImei },
          oldSensorName,
          newSensorName,
        }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || "Failed to rename room");
      }

      const updatedSensors = sensors.map((sensor, index) =>
        index === editingIndex ? { ...sensor, sensor: newSensorName } : sensor
      );
      setSensors(updatedSensors);
      setEditingIndex(-1);
      setEditingName("");
    } catch (error) {
      console.error("Rename room failed:", error);
      alert(error.message || "Unable to rename room");
    }
  };

  const cancelRename = () => {
    setEditingIndex(-1);
    setEditingName("");
  };

  const getCardWidthVw = (count) => {
    if (count <= 1) return 50;
    if (count === 2) return 30;
    return Math.max(10, Math.min(28, 90 / count));
  };

  const cardWidthVw = getCardWidthVw(sensors.length);
  const formatKey = (key) => key.toUpperCase() === "CO2" ? "CO2" : key.charAt(0).toUpperCase() + key.slice(1);

  return (
    <div className="mushroom-dashboard">
      <div
        className="mushroom-cards-container"
        style={{ "--mush-card-width": `${cardWidthVw}vw` }}
      >
        {errorMessage && sensors.length === 0 && (
          <div className="mushroom-error" role="alert">
            {errorMessage}
          </div>
        )}
        {sensors.map((sensor, index) => (
          <div
            key={index}
            className="mushroom-card"
            onClick={() => handleCardClick(sensor)}
            style={{ cursor: "pointer" }}
          >
            <div className="mushroom-cap">
              {editingIndex === index ? (
                <input
                  type="text"
                  value={editingName}
                  autoFocus
                  onClick={(event) => event.stopPropagation()}
                  onChange={(event) => setEditingName(event.target.value)}
                  onBlur={cancelRename}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      handleRenameSave();
                    } else if (event.key === "Escape") {
                      cancelRename();
                    }
                  }}
                />
              ) : (
                <h2 onContextMenu={(event) => handleRoomRightClick(event, index)}>
                  {sensor.sensor}
                </h2>
              )}
              <div className="cap-spots"></div>
            </div>
            <div className="mushroom-stem">
              {Object.entries(sensor)
                .filter(([key]) => !["sensor", "name", "temperature", "humidity", "CO2"].includes(key))
                .map(([key, value]) => (
                  <p key={key}>
                    {formatKey(key)}: <strong>{value === "" || value === null || value === undefined ? "-" : String(value)}</strong>
                  </p>
                ))}
            </div>
          </div>
        ))}
      </div>
      {contextMenu.visible && (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            startRename(contextMenu.index);
          }}
          style={{
            position: "fixed",
            top: contextMenu.y,
            left: contextMenu.x,
            zIndex: 1000,
            padding: "6px 10px",
            border: "1px solid #ccc",
            background: "#fff",
            borderRadius: "6px",
            cursor: "pointer",
          }}
        >
          Rename
        </button>
      )}
    </div>
  );
}
