import React, { useEffect, useState } from "react";
import "./index.css";
import CONFIG from "./config";
import { useLocation, useNavigate } from "react-router-dom";

const normalizeGateway = (gateway) => {
  const imei = String(gateway?.imei ?? "").trim();
  const name = String(gateway?.name ?? "").trim();
  return { ...gateway, imei, name };
};

const mergeGateways = (backendGateways, localGateways) => {
  const merged = [];
  const seenImeis = new Set();

  [...backendGateways, ...localGateways].forEach((gateway) => {
    const normalized = normalizeGateway(gateway);
    if (!normalized.imei || seenImeis.has(normalized.imei)) {
      return;
    }
    seenImeis.add(normalized.imei);
    merged.push(normalized);
  });

  return merged;
};

export default function Gate() {
  const location = useLocation();
  const navigate = useNavigate();
  const stateGateways = Array.isArray(location.state?.gateways)
    ? location.state.gateways
    : null;
  const email =
    location.state?.email ||
    localStorage.getItem("loggedInEmail") ||
    "";
  const [gateways, setGateways] = useState([]);
  const [loading, setLoading] = useState(!stateGateways);
  const [cardLoadingImei, setCardLoadingImei] = useState("");
  const [error, setError] = useState("");

  const handleGatewayClick = async (gateway) => {
    try {
      setCardLoadingImei(gateway.imei);
      const response = await fetch(`${CONFIG.BASE_IP}/api/sensors/by-gateway`, {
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
          sensors: Array.isArray(data?.sensors) ? data.sensors : [],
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
      setGateways(mergeGateways(stateGateways, []));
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
          body: JSON.stringify({ email }),
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data?.message || "Failed to fetch gateways");
        }

        if (!isMounted) {
          return;
        }

        const backendGateways = Array.isArray(data?.gateways) ? data.gateways : [];
        const localGateways = JSON.parse(
          localStorage.getItem("sidebarAddedGateways") || "[]",
        );
        const merged = mergeGateways(backendGateways, localGateways);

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
  }, [stateGateways, email]);

  return (
    <div className="room-dashboard">
      <div className="gate-layout">
        <div className="gate-right">
          {loading && <div className="gate-page-message">Loading gateways...</div>}
          {error && !loading && <div className="gate-page-message">{error}</div>}
          {!loading && !error && (
            <div className="gateway-cards-container">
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
