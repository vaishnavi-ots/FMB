import React from "react";
import "./index.css";
import CONFIG from "./config";

export default function Gate() {
  const gateways = [
    { name: "Gateway Alpha", imei: "356789012345678" },
    { name: "Gateway Beta", imei: "356789098765432" },
    { name: "Gateway Gamma", imei: "356789011122233" },
  ];

  return (
    <div className="room-dashboard">
      <h1 className="room-title">Gateways</h1>

      <div className="gate-layout">
        {/* LEFT COLUMN (NO CARD) */}
        <div className="gate-left-column">
          <h3 className="gate-left-title">
            Total Gateways ({gateways.length})
          </h3>

          <div className="gate-list">
            {gateways.map((gw, index) => (
              <div key={index} className="gate-list-item">
                {gw.name}
              </div>
            ))}
          </div>

          <button className="action-btn save gate-add-btn">
            + Add Gateway
          </button>
        </div>

        {/* RIGHT COLUMN */}
        <div className="gate-right">
          <div className="mushroom-cards-container">
            {gateways.map((gw, index) => (
              <div className="info-card gateway-card" key={index}>
                <h3>{gw.name}</h3>
                <p><strong>IMEI:</strong> {gw.imei}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}