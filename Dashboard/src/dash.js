import React from "react";
import "./index.css";
import mushroom from "./assets/mushroom.jpeg";
import polyhouse from "./assets/Polyhouse.webp";
import { useNavigate } from "react-router-dom";

export default function MushDash() {
  const navigate = useNavigate();
  // navigation handlers
  const handleMushroomClick = () => {
    navigate("/mushdash"); // or another page name, e.g., /mushroom-dashboard
  };

  const handlePolyhouseClick = () => {
    navigate("/polyhouse"); // or wherever you want the right side arrow to go
  };
  return (
    <div className="mushdash-container">
      {/* LEFT SIDE */}
      <div className="left-section">
        <img src={mushroom} alt="mushroom" className="mushroom-static" />
        <h1 className="mush-title">Mushroom Dashboard</h1>
        <button className="arrow-btn" onClick={handleMushroomClick}></button>
      </div>

        {/* RIGHT SIDE */}
      <div className="right-section">
        <img src={polyhouse} alt="polyhouse" className="mushroom-static" />
        <h1 className="mush-title">PolyHouse Dashboard</h1>
        <button className="arrow-btn" onClick={handlePolyhouseClick}></button>
      </div>
    </div>
  );
}