import React, { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import "./index.css";
import CONFIG from "./config";

const PAGE_TITLES = {
  "/dash": "Dashboard Home",
  "/gate": "Mushroom Gateways",
  "/mushdash": "Mushroom Dashboard",
  "/sensors": "Sensor Details",
  "/reports": "Reports",
  "/graphs": "Graphs",
};

const PAGE_THEME_CLASS = {
  "/dash": "app-theme-main",
  "/gate": "app-theme-main",
  "/mushdash": "app-theme-main",
  "/sensors": "app-theme-main",
  "/reports": "app-theme-main",
  "/graphs": "app-theme-main",
};

const toBoolean = (value) => {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") return value.toLowerCase() === "true";
  if (typeof value === "number") return value === 1;
  return false;
};

const isValidPhone = (value) => /^\d{10}$/.test(value);

const normalizeGateway = (gateway) => {
  const imei = String(gateway?.imei ?? "").trim();
  const name = String(gateway?.name ?? "").trim();
  return { ...gateway, imei, name };
};

const mergeGateways = (backendGateways) => {
  const merged = [];
  const seenImeis = new Set();

  backendGateways.forEach((gateway) => {
    const normalized = normalizeGateway(gateway);
    if (!normalized.imei || seenImeis.has(normalized.imei)) {
      return;
    }
    seenImeis.add(normalized.imei);
    merged.push(normalized);
  });

  return merged;
};

export default function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const email = localStorage.getItem("loggedInEmail") || "";
  const previousMobileViewportRef = useRef(null);
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth <= 768 : false,
  );
  const isGateRoute = location.pathname === "/gate";
  const isSensorsRoute = location.pathname === "/sensors";
  const isMushdashRoute = location.pathname === "/mushdash";
  const isReportsRoute = location.pathname === "/reports";
  const isGraphsRoute = location.pathname === "/graphs";
  const sensorPageTitle = location.state?.sensor?.sensor
    ? `🍄 ${location.state.sensor.sensor} Configuration`
    : "Sensor Details";
  const pageTitle = isSensorsRoute
    ? sensorPageTitle
    : PAGE_TITLES[location.pathname] || "Dashboard";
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
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [showProfilePassword, setShowProfilePassword] = useState(false);
  const [profileData, setProfileData] = useState({
    username: "",
    email: "",
    phone: "",
    password: "",
    mushroom: false,
    poly: false,
  });

  useEffect(() => {
    const syncViewport = () => {
      const isMobile = window.innerWidth <= 768;
      setIsMobileViewport(isMobile);
      const previousIsMobile = previousMobileViewportRef.current;

      if (previousIsMobile === null) {
        setIsSidebarOpen(!isMobile);
      } else if (previousIsMobile !== isMobile) {
        setIsSidebarOpen(!isMobile);
      }

      previousMobileViewportRef.current = isMobile;
    };

    syncViewport();
    window.addEventListener("resize", syncViewport);

    return () => {
      window.removeEventListener("resize", syncViewport);
    };
  }, []);

  useEffect(() => {
    if (isGateRoute) {
      setIsGatewayMenuOpen(true);
    }
  }, [isGateRoute]);

  useEffect(() => {
    let isMounted = true;

    if (!isGateRoute || !email) {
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
        setGateways(mergeGateways(backendGateways));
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
  }, [isGateRoute, email]);

  const openAddGatewayModal = () => {
    setShowAddGatewayModal(true);
  };

  const closeAddGatewayModal = () => {
    setShowAddGatewayModal(false);
    setNewGatewayName("");
    setNewGatewayImei("");
  };

  const handleAddGatewaySave = async () => {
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

    if (!email) {
      alert("User session not found. Please login again.");
      return;
    }

    const alreadyExists = gateways.some(
      (gateway) => normalizeGateway(gateway).imei === imei,
    );
    if (alreadyExists) {
      alert("Gateway with this IMEI already exists");
      return;
    }

    try {
      const response = await fetch(`${CONFIG.BASE_IP}/api/gateways/add`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name, imei }),
      });
      const data = await response.json();

      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Unable to add gateway");
      }

      const updated = Array.isArray(data?.gateways)
        ? data.gateways
        : [...gateways, { name, imei }];
      setGateways(mergeGateways(updated));
      closeAddGatewayModal();
    } catch (_error) {
      alert("Unable to add gateway");
    }
  };

  const handleSidebarGatewayClick = async (gateway) => {
    try {
      setGatewayListLoadingImei(gateway.imei);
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
      if (isMobileViewport) {
        setIsSidebarOpen(false);
      }
      navigate("/mushdash", {
        state: {
          gatewayImei: gateway.imei,
          sensors: Array.isArray(data?.sensors) ? data.sensors : [],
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
      return;
    }

    if (isMobileViewport) {
      setIsSidebarOpen(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("allowedMushroom");
    localStorage.removeItem("allowedPoly");
    localStorage.removeItem("loggedInEmail");
    localStorage.removeItem("loggedInUsername");
    localStorage.removeItem("selectedGatewayImei");
    localStorage.removeItem("sidebarAddedGateways");
    navigate("/");
  };

  const handleOpenProfile = async () => {
    setShowProfileModal(true);
    setProfileLoading(true);
    setShowProfilePassword(false);

    try {
      const response = await fetch(`${CONFIG.BASE_IP}/api/user/profile`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();

      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Unable to load profile");
      }

      setProfileData({
        username: data.user?.username || "",
        email: data.user?.email || "",
        phone: data.user?.phone || "",
        password: data.user?.password || "",
        mushroom: toBoolean(data.user?.mushroom),
        poly: toBoolean(data.user?.poly),
      });
    } catch (_error) {
      alert("Unable to load profile details");
      setProfileData({
        username: "",
        email: "",
        phone: "",
        password: "",
        mushroom: false,
        poly: false,
      });
    } finally {
      setProfileLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    const payload = {
      username: profileData.username.trim(),
      email,
      phone: profileData.phone.trim(),
      password: profileData.password.trim(),
      mushroom: toBoolean(profileData.mushroom),
      poly: toBoolean(profileData.poly),
    };

    if (!payload.email || !payload.phone || !payload.password) {
      alert("Please fill in all profile fields");
      return;
    }
    if (!payload.username) {
      alert("Username is required");
      return;
    }
    if (!isValidPhone(payload.phone)) {
      alert("Phone number must be 10 digits");
      return;
    }
    if (!payload.mushroom && !payload.poly) {
      alert("Please select at least one vegetation option");
      return;
    }

    setProfileSaving(true);

    try {
      const response = await fetch(`${CONFIG.BASE_IP}/api/user/update`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();

      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Unable to save profile");
      }

      localStorage.setItem("allowedMushroom", String(toBoolean(data?.mushroom)));
      localStorage.setItem("allowedPoly", String(toBoolean(data?.poly)));
      localStorage.setItem("loggedInUsername", payload.username);
      alert("Profile updated successfully");
      setShowProfileModal(false);
    } catch (_error) {
      alert("Unable to save profile details");
    } finally {
      setProfileSaving(false);
    }
  };

  return (
    <div
      className={`app-shell ${themeClass} ${
        isSidebarOpen ? "app-shell-sidebar-open" : "app-shell-sidebar-collapsed"
      } ${isGateRoute ? "app-shell-gate-route" : ""} ${
        isSensorsRoute ? "app-shell-sensors-route" : ""
      } ${isMushdashRoute ? "app-shell-mushdash-route" : ""
      } ${isReportsRoute ? "app-shell-reports-route" : ""
      } ${isGraphsRoute ? "app-shell-graphs-route" : ""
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
        <button
          type="button"
          className="app-user-btn"
          aria-label="Edit profile"
          title="Edit profile"
          onClick={handleOpenProfile}
        >
          <svg className="app-user-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4Zm0 2c-3.87 0-7 2.01-7 4.5V20h14v-1.5c0-2.49-3.13-4.5-7-4.5Z" />
          </svg>
        </button>
      </header>

      <div className="app-body">
        {isMobileViewport && isSidebarOpen && (
          <button
            type="button"
            className="app-sidebar-backdrop"
            onClick={() => setIsSidebarOpen(false)}
            aria-label="Close sidebar"
          />
        )}
        <aside className="app-sidebar">
          <h2 className="app-brand">{isSidebarOpen ? "FMB Dash" : "FMB"}</h2>
          {isSidebarOpen && (
          <nav className="app-nav">
            <NavLink
              to="/dash"
              className={({ isActive }) =>
                isActive ? "app-nav-link app-nav-link-active" : "app-nav-link"
              }
              onClick={() => isMobileViewport && setIsSidebarOpen(false)}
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
              onClick={() => isMobileViewport && setIsSidebarOpen(false)}
            >
              Mushrooms
            </NavLink>
            <NavLink
              to="/graphs"
              className={({ isActive }) =>
                isActive ? "app-nav-link app-nav-link-active" : "app-nav-link"
              }
              onClick={() => isMobileViewport && setIsSidebarOpen(false)}
            >
              Graphs
            </NavLink>
            <NavLink
              to="/reports"
              className={({ isActive }) =>
                isActive ? "app-nav-link app-nav-link-active" : "app-nav-link"
              }
              onClick={() => isMobileViewport && setIsSidebarOpen(false)}
            >
              Reports
            </NavLink>
            {location.pathname === "/sensors" && (
              <span className="app-nav-link app-nav-link-active">Sensor Details</span>
            )}
          </nav>
          )}
          {isSidebarOpen && (
          <button className="app-logout-btn" onClick={handleLogout}>
            Logout
          </button>
          )}
        </aside>
        <main
          className={`app-content ${isGateRoute ? "app-content-gate-route" : ""} ${
            isSensorsRoute ? "app-content-sensors-route" : ""
          } ${isMushdashRoute ? "app-content-mushdash-route" : ""
          } ${isReportsRoute ? "app-content-reports-route" : ""
          } ${isGraphsRoute ? "app-content-graphs-route" : ""
          }`}
        >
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

      {showProfileModal && (
        <div className="modal-overlay">
          <div className="modal">
            <h3>Edit Profile</h3>
            {profileLoading ? (
              <p>Loading profile...</p>
            ) : (
              <>
                <input
                  type="text"
                  placeholder="Username"
                  value={profileData.username}
                  onChange={(e) =>
                    setProfileData((prev) => ({ ...prev, username: e.target.value }))
                  }
                />
                <input
                  type="email"
                  placeholder="Email Id"
                  value={profileData.email}
                  disabled
                />
                <input
                  type="tel"
                  placeholder="Phone Number"
                  value={profileData.phone}
                  maxLength={10}
                  onChange={(e) =>
                    setProfileData((prev) => ({
                      ...prev,
                      phone: e.target.value.replace(/\D/g, ""),
                    }))
                  }
                />
                <div className="profile-password-row">
                  <input
                    type={showProfilePassword ? "text" : "password"}
                    placeholder="Password"
                    value={profileData.password}
                    onChange={(e) =>
                      setProfileData((prev) => ({ ...prev, password: e.target.value }))
                    }
                  />
                  <button
                    type="button"
                    className="profile-password-toggle-btn"
                    aria-label={showProfilePassword ? "Hide password" : "Show password"}
                    title={showProfilePassword ? "Hide password" : "Show password"}
                    onClick={() => setShowProfilePassword((prev) => !prev)}
                  >
                    {showProfilePassword ? (
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M3.27 2 2 3.27l4.2 4.2C4.2 8.95 2.72 10.8 2 12c1.73 2.88 4.81 6 10 6 2.1 0 3.95-.53 5.54-1.4L20.73 20 22 18.73 3.27 2Zm8.77 8.77 1.96 1.96a2.97 2.97 0 0 1-1.96-1.96Zm-3.02-3.02 1.64 1.64a2.98 2.98 0 0 1 3.95 3.95l1.64 1.64c.48-.82.75-1.8.75-2.98a5 5 0 0 0-7.98-4.25ZM12 6c5.19 0 8.27 3.12 10 6-.53.89-1.39 2.14-2.62 3.26l-1.42-1.42A8.91 8.91 0 0 0 19.88 12C18.25 9.27 15.57 7.5 12 7.5c-.64 0-1.25.06-1.83.18L8.94 6.45A10.82 10.82 0 0 1 12 6Z" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M12 5c-5.19 0-8.27 3.12-10 6 1.73 2.88 4.81 6 10 6s8.27-3.12 10-6c-1.73-2.88-4.81-6-10-6Zm0 10a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm0-2.5A1.5 1.5 0 1 0 12 9a1.5 1.5 0 0 0 0 3.5Z" />
                      </svg>
                    )}
                  </button>
                </div>
                <p style={{ fontWeight: "bold", margin: "10px 0 6px 0" }}>
                  Vegetation Access
                </p>
                <div className="checkbox-row">
                  <input
                    type="checkbox"
                    name="mushroom"
                    checked={profileData.mushroom}
                    onChange={(e) =>
                      setProfileData((prev) => ({
                        ...prev,
                        mushroom: e.target.checked,
                      }))
                    }
                  />
                  <span>Mushroom Dashboard</span>
                  <input
                    type="checkbox"
                    name="poly"
                    checked={profileData.poly}
                    onChange={(e) =>
                      setProfileData((prev) => ({
                        ...prev,
                        poly: e.target.checked,
                      }))
                    }
                  />
                  <span>Polyhouse Dashboard</span>
                </div>
                <div style={{ marginTop: "10px" }}>
                  <button
                    type="button"
                    className="l1"
                    onClick={handleSaveProfile}
                    disabled={profileSaving}
                  >
                    {profileSaving ? "Saving..." : "Save"}
                  </button>
                  <button
                    type="button"
                    className="cancel-btn"
                    onClick={() => {
                      setShowProfileModal(false);
                      setShowProfilePassword(false);
                    }}
                    disabled={profileSaving}
                  >
                    Cancel
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
