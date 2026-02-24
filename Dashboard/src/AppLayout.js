import React, { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import "./index.css";
import CONFIG from "./config";

const PAGE_TITLES = {
  "/dash": "Dashboard Home",
  "/gate": "Mushroom Gateways",
  "/mushdash": "Mushroom Dashboard",
  "/rooms": "Room Details",
};

const PAGE_THEME_CLASS = {
  "/dash": "app-theme-main",
  "/gate": "app-theme-main",
  "/mushdash": "app-theme-main",
  "/rooms": "app-theme-main",
};

export default function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const userName = localStorage.getItem("loggedInUserName") || "User";
  const pageTitle = PAGE_TITLES[location.pathname] || "Dashboard";
  const themeClass = PAGE_THEME_CLASS[location.pathname] || "app-theme-main";
  const [gateways, setGateways] = useState([]);
  const [loadingGateways, setLoadingGateways] = useState(false);
  const [gatewayError, setGatewayError] = useState("");
  const [gatewayListLoadingImei, setGatewayListLoadingImei] = useState("");
  const [isGatewayMenuOpen, setIsGatewayMenuOpen] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [showAddGatewayModal, setShowAddGatewayModal] = useState(false);
  const [newGatewayName, setNewGatewayName] = useState("");
  const [newGatewayImei, setNewGatewayImei] = useState("");

  const isGateRoute = location.pathname === "/gate";

  useEffect(() => {
    if (isGateRoute) {
      setIsGatewayMenuOpen(true);
    }
  }, [isGateRoute]);

  useEffect(() => {
    let isMounted = true;

    if (!isGateRoute || !userName) {
      return () => {
        isMounted = false;
      };
    }

    const fetchGateways = async () => {
      setLoadingGateways(true);
      setGatewayError("");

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
      } catch (_error) {
        if (isMounted) {
          setGatewayError("Unable to load gateways");
          setGateways([]);
        }
      } finally {
        if (isMounted) {
          setLoadingGateways(false);
        }
      }
    };

    fetchGateways();

    return () => {
      isMounted = false;
    };
  }, [isGateRoute, userName]);

  const openAddGatewayModal = () => {
    setShowAddGatewayModal(true);
  };

  const closeAddGatewayModal = () => {
    setShowAddGatewayModal(false);
    setNewGatewayName("");
    setNewGatewayImei("");
  };

  const handleAddGatewaySave = () => {
    const name = newGatewayName.trim();
    const imei = newGatewayImei.trim();

    if (!name || !imei) {
      alert("Please enter gateway name and IMEI number");
      return;
    }

    if (!/^\d+$/.test(imei)) {
      alert("IMEI must contain only numbers");
      return;
    }

    const alreadyExists = gateways.some((gateway) => gateway.imei === imei);
    if (alreadyExists) {
      alert("Gateway with this IMEI already exists");
      return;
    }

    const updated = [...gateways, { name, imei }];
    setGateways(updated);
    localStorage.setItem("sidebarAddedGateways", JSON.stringify(updated));
    closeAddGatewayModal();
  };

  const handleSidebarGatewayClick = async (gateway) => {
    try {
      setGatewayListLoadingImei(gateway.imei);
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
    } catch (_error) {
      alert("Unable to load sensors for the selected gateway");
    } finally {
      setGatewayListLoadingImei("");
    }
  };

  const handleGateNavClick = (event) => {
    if (isGateRoute) {
      event.preventDefault();
      setIsGatewayMenuOpen((prev) => !prev);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("allowedVegetation");
    localStorage.removeItem("loggedInUserName");
    localStorage.removeItem("selectedGatewayImei");
    navigate("/");
  };

  return (
    <div
      className={`app-shell ${themeClass} ${
        isSidebarOpen ? "app-shell-sidebar-open" : "app-shell-sidebar-collapsed"
      }`}
    >
      <header className="app-topbar">
        <button
          type="button"
          className="app-sidebar-toggle-btn"
          onClick={() => setIsSidebarOpen((prev) => !prev)}
          aria-label={isSidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
          title={isSidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
        >
          <svg
            className="app-sidebar-toggle-icon"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>
        <h1>{pageTitle}</h1>
        <span>{userName}</span>
      </header>

      <div className="app-body">
        <aside className="app-sidebar">
          <h2 className="app-brand">{isSidebarOpen ? "FMB Dash" : "FMB"}</h2>
          {isSidebarOpen && (
          <nav className="app-nav">
            <NavLink
              to="/dash"
              className={({ isActive }) =>
                isActive ? "app-nav-link app-nav-link-active" : "app-nav-link"
              }
            >
              Home
            </NavLink>
            <NavLink
              to="/gate"
              className={({ isActive }) =>
                isActive ? "app-nav-link app-nav-link-active" : "app-nav-link"
              }
              onClick={handleGateNavClick}
            >
              Gateways
            </NavLink>
            {isGateRoute && (
              <div
                className={`app-gateway-submenu ${
                  isGatewayMenuOpen ? "app-gateway-submenu-open" : "app-gateway-submenu-closed"
                }`}
              >
                <div className="app-gateway-subtitle">
                  Total Gateways ({gateways.length})
                </div>
                <div className="app-gateway-list">
                  {loadingGateways && (
                    <div className="app-gateway-item">Loading gateways...</div>
                  )}
                  {gatewayError && !loadingGateways && (
                    <div className="app-gateway-item">{gatewayError}</div>
                  )}
                  {!loadingGateways &&
                    !gatewayError &&
                    gateways.map((gw, index) => (
                      <button
                        key={`${gw.imei}-${index}`}
                        className="app-gateway-item app-gateway-item-btn"
                        onClick={() => handleSidebarGatewayClick(gw)}
                      >
                        {gatewayListLoadingImei === gw.imei
                          ? `Loading ${gw.name}...`
                          : gw.name}
                      </button>
                    ))}
                </div>
                <button className="app-add-gateway-btn" onClick={openAddGatewayModal}>
                  + Add Gateway
                </button>
              </div>
            )}
            <NavLink
              to="/mushdash"
              className={({ isActive }) =>
                isActive ? "app-nav-link app-nav-link-active" : "app-nav-link"
              }
            >
              Mushrooms
            </NavLink>
            {location.pathname === "/rooms" && (
              <span className="app-nav-link app-nav-link-active">Room Details</span>
            )}
          </nav>
          )}
          {isSidebarOpen && (
          <button className="app-logout-btn" onClick={handleLogout}>
            Logout
          </button>
          )}
        </aside>
        <main className="app-content">
          <Outlet />
        </main>
      </div>

      {showAddGatewayModal && (
        <div className="modal-overlay">
          <div className="modal">
            <h3>Add Gateway</h3>
            <input
              type="text"
              placeholder="Gateway Name"
              value={newGatewayName}
              onChange={(e) => setNewGatewayName(e.target.value)}
            />
            <input
              type="text"
              placeholder="IMEI Number"
              value={newGatewayImei}
              onChange={(e) => setNewGatewayImei(e.target.value.replace(/\D/g, ""))}
            />
            <div style={{ marginTop: "10px" }}>
              <button type="button" className="l1" onClick={handleAddGatewaySave}>
                Save
              </button>
              <button type="button" className="cancel-btn" onClick={closeAddGatewayModal}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}