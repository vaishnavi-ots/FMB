import React, { useState } from 'react';
import { useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, useNavigate } from 'react-router-dom';
import './index.css';
import MushDash from './dash';
import MushroomDashboard from './mushdash';
import SensorDetails from './sensors';
import Reports from './reports';
import Graphs from './graphs';
import CONFIG from "./config";
import Gate from "./gate";
import AppLayout from "./AppLayout";

const toBoolean = (value) => {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") return value.toLowerCase() === "true";
  if (typeof value === "number") return value === 1;
  return false;
};

const isValidEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const isValidPhone = (value) => /^\d{10}$/.test(value);


function App() {
  const [loginType, setLoginType] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [otpRequested, setOtpRequested] = useState(false);
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [registerData, setRegisterData] = useState({
    username: '',
    email: '',
    phone: '',
    password: '',
    mushroom: false,
    poly: false
  });

  const navigate = useNavigate();

  useEffect(() => {
    const container = document.getElementById("bubbleContainer");
    if (!container) return; // Guard for container existence

    const bubbleCount = 45;
    const bubbles = [];
    const cols = 6;
    const spacingVW = 10; // Spacing in viewport width (vw)
    const minSizeVW = 1.8; // Minimum size in vw
    const maxSizeVW = 2.5; // Maximum size in vw
    let positions = [];

    // Function to calculate and update bubble positions based on current viewport size
    const updatePositionsAndStyle = () => {
      // 1. Determine the center point of the viewport in pixels
      const centerX = window.innerWidth / 2;
      const centerY = window.innerHeight / 2;

      // 2. Calculate the total pixel width/height of the bubble cluster
      // Cluster width = (cols - 1) * spacingVW * (window.innerWidth / 100)
      const clusterPixelWidth = (cols - 1) * (spacingVW / 100 * window.innerWidth);
      const clusterPixelHeight = (Math.ceil(bubbleCount / cols) - 1) * (spacingVW / 100 * Math.min(window.innerWidth, window.innerHeight));

      // 3. Determine the cluster's top-left starting position
      // Start X should be CenterX minus half of the total cluster width.
      const clusterXBase = centerX - (clusterPixelWidth / 2);
      // Start Y should be CenterY minus half of the total cluster height.
      const clusterYBase = centerY - (clusterPixelHeight / 2);
      positions = [];

      // Pre-calc cluster positions using the base cluster position and responsive spacing
      for (let i = 0; i < bubbleCount; i++) {
          const row = Math.floor(i / cols);
          const col = i % cols;

          // Calculate position in pixels: Base position + (column/row index * responsive spacing in pixels)
          const px = clusterXBase + col * (spacingVW / 100 * window.innerWidth);
          const py = clusterYBase + row * (spacingVW / 100 * window.innerWidth);

          positions.push({ x: px, y: py });
      }

      // If bubbles already exist, update their target and current positions
      if (bubbles.length > 0) {
          bubbles.forEach((b, i) => {
              b.targetX = positions[i].x;
              b.targetY = positions[i].y;
              // Instantly update current position to new target to avoid jolt
              b.x = b.targetX; 
              b.y = b.targetY;

              // Update size for responsiveness
              const size = minSizeVW + Math.random() * (maxSizeVW - minSizeVW);
              b.el.style.width = size + "vw";
              b.el.style.height = size + "vw";
          });
      }
  };

  // --- Initial setup (runs only on mount) ---
  // Create and append all bubble elements
  for (let i = 0; i < bubbleCount; i++) {
      const b = document.createElement("div");
      b.className = "bubble";
      container.appendChild(b);

      // Initial setup for the bubble object
      bubbles.push({
          el: b,
          x: 0, // Will be set by updatePositionsAndStyle
          y: 0,
          vx: 0,
          vy: 0,
          targetX: 0, // Will be set by updatePositionsAndStyle
          targetY: 0,
      });
  }

  // Call once to set initial positions and sizes
  updatePositionsAndStyle();

    // Animation loop
    function animate() {
      bubbles.forEach((b) => {
        b.x += b.vx;
        b.y += b.vy;

        b.vx *= 0.95;
        b.vy *= 0.95;

        // Apply transform
        b.el.style.transform = `translate(${b.x}px, ${b.y}px) translateZ(0)`;
      });

      requestAnimationFrame(animate);
    }

    animate();

    let regroupTimer = null;

    const handleMouseMove = (e) => {
      const mx = e.clientX;
      const my = e.clientY;

      bubbles.forEach((b) => {
        const dx = b.x - mx;
        const dy = b.y - my;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < 160) {
          // Scatter strongly
          b.vx = (Math.random() - 0.5) * 20;
          b.vy = (Math.random() - 0.5) * 20;
        }
      });

      // Reset regroup timer
      clearTimeout(regroupTimer);

      regroupTimer = setTimeout(() => {
        // Regroup perfectly into aligned cluster
        bubbles.forEach((b) => {
          b.vx = (b.targetX - b.x) * 0.05;
          b.vy = (b.targetY - b.y) * 0.05;
        });
      }, 1000);
    };

    // --- New: Resize Listener ---
    let resizeTimeout;
    const handleResize = () => {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(updatePositionsAndStyle, 250); // Debounce
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("resize", handleResize); // Clean up resize listener
    }
  }, []);

  const openModal = (type) => {
    setLoginType(type);
    setOtpRequested(false);
    setShowLoginPassword(false);
    setIdentifier('');
    setPassword('');
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setLoginType(null);
    setOtpRequested(false);
    setShowLoginPassword(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loginType === 'phone' && !otpRequested) {
      if (!identifier) {
        alert('Please enter phone number');
        return;
      }
      if (!isValidPhone(identifier)) {
        alert('Phone number must be 10 digits');
        return;
      }
      try {
        const response = await fetch(`${CONFIG.BASE_IP}/api/issueOtp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phoneNumber: identifier }),
        });

        const responseData = await response.json();

        if (response.ok && responseData?.responseData?.message === 'OTP sent successfully') {
          setOtpRequested(true);
          setPassword('');
          setShowLoginPassword(false);
          alert(responseData.message || 'OTP sent to your phone number');
        } else {
          alert(responseData?.message || 'Failed to send OTP');
        }
      } catch (error) {
        console.error('Issue OTP error:', error);
        alert('Server error. Please try again later.');
      }
      return;
    }

    const trimmedIdentifier = identifier.trim();
    if (!trimmedIdentifier || !password) {
      alert(loginType === 'phone' ? 'Please enter OTP' : 'Please fill in all fields');
      return;
    }
    if (loginType === "email" && !isValidEmail(trimmedIdentifier)) {
      alert("Please enter a valid email");
      return;
    }
    if (loginType === "phone" && !otpRequested && !isValidPhone(trimmedIdentifier)) {
      alert("Phone number must be 10 digits");
      return;
    }
    try {
      const response = await fetch(`${CONFIG.BASE_IP}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ loginType, identifier: trimmedIdentifier, password }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        const user = data.user || {};
        const username = data.username || user.username || identifier;
        const email =
          data.email || user.email || (loginType === "email" ? identifier : "");

        if (!email && loginType === "email") {
          alert("Email not found for this account. Please contact admin.");
          return;
        }
        const mushroom = toBoolean(
          data.mushroom !== undefined ? data.mushroom : user.mushroom
        );
        const poly = toBoolean(
          data.poly !== undefined ? data.poly : user.poly
        );
        localStorage.setItem('allowedMushroom', String(mushroom));
        localStorage.setItem('allowedPoly', String(poly));
        localStorage.setItem('loggedInEmail', email);
        localStorage.setItem('loggedInUsername', username);
        closeModal();
        navigate('/dash', { state: { mushroom, poly, username, email } });
      } else {
        alert(data.message || 'Login failed');
      }
    } catch (error) {
      console.error('Login error:', error);
      alert('Server error. Please try again later.');
    }
  };

  const getLabel = () => {
    switch (loginType) {
      case 'email': return 'Email Id';
      case 'phone': return 'Phone Number';
      case 'username': return 'Username';
      default: return 'Identifier';
    }
  };

  // ---------- Registration ----------
  const openRegisterModal = () => {
    setShowRegisterModal(true);
    setShowRegisterPassword(false);
    setShowModal(false);
  };

  const closeRegisterModal = () => {
    setShowRegisterModal(false);
    setShowRegisterPassword(false);
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    const username = registerData.username.trim();
    const email = registerData.email.trim();
    const phone = registerData.phone.trim();
    const password = registerData.password.trim();
    const mushroom = toBoolean(registerData.mushroom);
    const poly = toBoolean(registerData.poly);

    if (!username || !email || !phone || !password) {
      alert('Please fill in all fields');
      return;
    }
    if (!isValidEmail(email)) {
      alert("Please enter a valid email");
      return;
    }
    if (!isValidPhone(phone)) {
      alert("Phone number must be 10 digits");
      return;
    }
    // At least one vegetation checkbox
    if (!mushroom && !poly) {
      alert("Please select at least one vegetation option");
      return;
    }

    try {
      const response = await fetch(`${CONFIG.BASE_IP}/api/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          email,
          phone,
          password,
          mushroom,
          poly,
        }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        alert(data.message);
        setRegisterData({ username: '', email: '', phone: '', password: '', mushroom:false, poly:false});
        setShowRegisterPassword(false);
        closeRegisterModal();
      } else {
        alert(data.message || 'Registration failed');
      }
    } catch (error) {
      console.error('Registration error:', error);
      alert('Server error. Please try again later.');
    }
  };

  return (
    <div className="app-container">
      <div className="bubble-bg" id="bubbleContainer"></div>
      <div className="login-container">
        <h2 style={{ marginBottom: '20px' }}>Select Login Method</h2>
        <button className="login-button" onClick={() => openModal('email')}>Login using Email Id</button>
        <button className="login-button" onClick={() => openModal('phone')}>Login using Phone Number</button>
        <button className="login-button" onClick={() => openModal('username')}>Login using Username</button>
        <p>Don’t have an account?{' '}<button className="create-btn" onClick={openRegisterModal}>Register</button></p>
      </div>

      {/* ---------- LOGIN MODAL ---------- */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <h3>Login with {getLabel()}</h3>
            <form onSubmit={handleSubmit}>
              {(loginType !== 'phone' || !otpRequested) && (
                <input
                  type={loginType === 'phone' ? 'tel' : 'text'}
                  placeholder={getLabel()}
                  value={identifier}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (loginType === 'phone') {
                      const numbersOnly = value.replace(/\D/g, '');
                      setIdentifier(numbersOnly);
                    } else {
                      setIdentifier(value);
                    }
                  }}
                  maxLength={loginType === 'phone' ? 10 : undefined}
                  inputMode={loginType === 'phone' ? 'numeric' : undefined}
                />
              )}
              {(loginType !== 'phone' || otpRequested) && (
                loginType === 'phone' ? (
                  <input
                    type="tel"
                    placeholder="Enter OTP"
                    value={password}
                    onChange={(e) => {
                      const numbersOnly = e.target.value.replace(/\D/g, '');
                      setPassword(numbersOnly);
                    }}
                    maxLength={6}
                    inputMode="numeric"
                  />
                ) : (
                  <div className="profile-password-row">
                    <input
                      type={showLoginPassword ? 'text' : 'password'}
                      placeholder="Enter password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      className="profile-password-toggle-btn"
                      aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                      title={showLoginPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowLoginPassword((prev) => !prev)}
                    >
                      {showLoginPassword ? (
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
                )
              )}
              <div style={{ marginTop: '10px' }}>
                <button type="submit" className="l1">
                  {loginType === 'phone' && !otpRequested ? 'Get OTP' : 'Login'}
                </button>
                <button type="button" onClick={closeModal} className="cancel-btn">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ---------- REGISTRATION MODAL ---------- */}
      {showRegisterModal && (
        <div className="modal-overlay">
          <div className="modal">
            <h3>Create New Account</h3>
            <form onSubmit={handleRegisterSubmit}>
              <input type="text" placeholder="Username" value={registerData.username} onChange={(e) => setRegisterData({ ...registerData, username: e.target.value })}/>
              <input type="email" placeholder="Email Id" value={registerData.email} onChange={(e) => setRegisterData({ ...registerData, email: e.target.value })}/>
              <input type="tel" placeholder="Phone Number" maxLength={10} value={registerData.phone} 
                onChange={(e) => {const numbersOnly = e.target.value.replace(/\D/g, '');
                  setRegisterData({ ...registerData, phone: numbersOnly });
                }}/>
              <div className="profile-password-row">
                <input
                  type={showRegisterPassword ? 'text' : 'password'}
                  placeholder="Create Password"
                  value={registerData.password}
                  onChange={(e) => setRegisterData({ ...registerData, password: e.target.value })}
                />
                <button
                  type="button"
                  className="profile-password-toggle-btn"
                  aria-label={showRegisterPassword ? 'Hide password' : 'Show password'}
                  title={showRegisterPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowRegisterPassword((prev) => !prev)}
                >
                  {showRegisterPassword ? (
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
              <p style={{fontWeight:'bold'}}>Please select your vegetation</p>
              <div className="checkbox-row">
                <input type="checkbox" name="mushroom" checked={registerData.mushroom} 
                 onChange={(e) => setRegisterData({ ...registerData, mushroom: e.target.checked })}/>
                 <span>Mushroom Dashboard</span>
                <input type="checkbox" name="poly" checked={registerData.poly} 
                 onChange={(e) => setRegisterData({ ...registerData, poly: e.target.checked })}/>
                 <span>Polyhouse Dashboard</span>
              </div>
              <div style={{ marginTop: '10px' }}>
                <button type="submit" className="l1">Register</button>
                <button type="button" onClick={closeRegisterModal} className="cancel-btn">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// --------- MAIN APP ROUTES ---------
function Main() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<App />} />
        <Route element={<AppLayout />}>
          <Route path="/dash" element={<MushDash />} />
          <Route path="/mushdash" element={<MushroomDashboard />} />
          <Route path="/sensors" element={<SensorDetails />} />
          <Route path="/graphs" element={<Graphs />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/gate" element={<Gate />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<Main />);
