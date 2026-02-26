import React from "react";
import "./index.css";
import mushroom from "./assets/mushroom.jpeg";
import polyhouse from "./assets/Polyhouse.webp";
import { useLocation, useNavigate } from "react-router-dom";
import CONFIG from "./config";

export default function MushDash() {
  const navigate = useNavigate();
  const location = useLocation();
  const vegetation = (
    location.state?.vegetation ||
    localStorage.getItem("allowedVegetation") ||
    ""
  ).toLowerCase();
  const username =
    location.state?.username ||
    localStorage.getItem("loggedInUsername") ||
    localStorage.getItem("loggedInUserName") ||
    "";

  const hasVegetationValue = Boolean(vegetation);
  const showMushroom = hasVegetationValue
    ? vegetation.includes("mushroom")
    : true;
  const showPolyhouse = hasVegetationValue
    ? vegetation.includes("polyhouse")
    : true;

  // navigation handlers
  const handleMushroomClick = async () => {
    if (!username) {
      alert("User name is not available. Please login again.");
      return;
    }

    try {
      const response = await fetch(`${CONFIG.BASE_IP}/api/gateways/by-user`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username }),
      });
      const data = await response.json();

      if (!response.ok) {
        alert(data?.message || "Failed to load assigned gateways");
        return;
      }

      navigate("/gate", {
        state: {
          username,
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