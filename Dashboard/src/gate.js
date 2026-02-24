import React, { useEffect, useState } from "react";
import "./index.css";
import CONFIG from "./config";
import { useLocation, useNavigate } from "react-router-dom";

export default function Gate() {
  const location = useLocation();
  const navigate = useNavigate();
  const stateGateways = Array.isArray(location.state?.gateways)
    ? location.state.gateways
    : null;
  const userName =
    location.state?.userName || localStorage.getItem("loggedInUserName") || "";
  const [gateways, setGateways] = useState([]);
  const [loading, setLoading] = useState(!stateGateways);
  const [cardLoadingImei, setCardLoadingImei] = useState("");
  const [error, setError] = useState("");

  const handleGatewayClick = async (gateway) => {
    try {
      setCardLoadingImei(gateway.imei);
      const response = await fetch(`${CONFIG.BASE_IP}/api/rooms/by-gateway`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imei: gateway.imei }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || "Failed to fetch gateway sensors");
      }

      localStorage.setItem("selectedGatewayImei", gateway.imei);
      navigate("/mushdash", {
        state: {
          gatewayImei: gateway.imei,
          rooms: Array.isArray(data?.rooms) ? data.rooms : [],
        },
      });
    } catch (_err) {
      alert("Unable to load sensors for the selected gateway");
    } finally {
      setCardLoadingImei("");
    }
  };

  useEffect(() => {
    let isMounted = true;

    if (stateGateways) {
      setGateways(stateGateways);
      setLoading(false);
      return () => {
        isMounted = false;
      };
    }

    const fetchGateways = async () => {
      try {
        const response = await fetch(`${CONFIG.BASE_IP}/api/gateways/by-user`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userName }),
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data?.message || "Failed to fetch gateways");
        }

        if (!isMounted) {
          return;
        }

        const backendGateways = Array.isArray(data?.gateways) ? data.gateways : [];
        const localGateways = JSON.parse(localStorage.getItem("sidebarAddedGateways") || "[]");
        const merged = [...backendGateways];

        localGateways.forEach((gw) => {
          if (!merged.some((item) => item.imei === gw.imei)) {
            merged.push(gw);
          }
        });

        setGateways(merged);
      } catch (_err) {
        if (isMounted) {
          setError("Unable to load gateways");
          setGateways([]);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchGateways();

    return () => {
      isMounted = false;
    };
  }, [stateGateways, userName]);

  return (
    <div className="room-dashboard">
      {/* <h1 className="room-title">Gateways</h1> */}

      <div className="gate-layout">
        <div className="gate-right">
          {loading && <div className="gate-page-message">Loading gateways...</div>}
          {error && !loading && <div className="gate-page-message">{error}</div>}
          {!loading && !error && (
            <div className="mushroom-cards-container">
              {gateways.map((gw, index) => (
                <div
                  className="info-card gateway-card"
                  key={index}
                  onClick={() => handleGatewayClick(gw)}
                  style={{ cursor: "pointer", opacity: cardLoadingImei === gw.imei ? 0.6 : 1 }}
                >
                  <h3>{gw.name}</h3>
                  <p>
                    <strong>IMEI:</strong> {gw.imei}
                  </p>
                  {cardLoadingImei === gw.imei && <p>Loading sensors...</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}