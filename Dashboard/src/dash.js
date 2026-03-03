import React from "react";
import "./index.css";
import mushroom from "./assets/mushroom.jpeg";
import polyhouse from "./assets/Polyhouse.webp";
import { useLocation, useNavigate } from "react-router-dom";
import CONFIG from "./config";

const toBoolean = (value) => {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") return value.toLowerCase() === "true";
  if (typeof value === "number") return value === 1;
  return false;
};

export default function MushDash() {
  const navigate = useNavigate();
  const location = useLocation();
  const stateMushroom = location.state?.mushroom;
  const statePoly = location.state?.poly;
  const storedMushroom = localStorage.getItem("allowedMushroom");
  const storedPoly = localStorage.getItem("allowedPoly");
  const email =
    location.state?.email ||
    localStorage.getItem("loggedInEmail") ||
    "";

  const showMushroom =
    stateMushroom !== undefined ? toBoolean(stateMushroom) : toBoolean(storedMushroom);
  const showPolyhouse =
    statePoly !== undefined ? toBoolean(statePoly) : toBoolean(storedPoly);

  // navigation handlers
  const handleMushroomClick = async () => {
    if (!email) {
      alert("Email is not available. Please login again.");
      return;
    }

    try {
      const response = await fetch(`${CONFIG.BASE_IP}/api/gateways/by-user`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();

      if (!response.ok) {
        alert(data?.message || "Failed to load assigned gateways");
        return;
      }

      navigate("/gate", {
        state: {
          email,
          gateways: Array.isArray(data?.gateways) ? data.gateways : [],
        },
      });
    } catch (error) {
      console.error("Gateway fetch error:", error);
      alert("Server error. Please try again later.");
    }
  };

  const handlePolyhouseClick = () => {
    navigate("/polyhouse"); // or wherever you want the right side arrow to go
  };
  return (
    <div className="mushdash-container">
      {/* LEFT SIDE */}
      {showMushroom && (
        <div className="left-section">
          <img src={mushroom} alt="mushroom" className="mushroom-static" />
          <h1 className="mush-title">Mushroom Dashboard</h1>
          <button className="arrow-btn" onClick={handleMushroomClick}></button>
        </div>
      )}

      {/* RIGHT SIDE */}
      {showPolyhouse && (
        <div className="right-section">
          <img src={polyhouse} alt="polyhouse" className="mushroom-static" />
          <h1 className="mush-title">PolyHouse Dashboard</h1>
          <button className="arrow-btn" onClick={handlePolyhouseClick}></button>
        </div>
      )}
    </div>
  );
}
