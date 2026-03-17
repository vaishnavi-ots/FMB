import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "./index.css";
import CONFIG from "./config";

export default function SensorDetails() {
  const location = useLocation();
  const navigate = useNavigate();
  const sensor = location.state?.sensor;

  useEffect(() => {
    if (sensor?.sensor) {
      const fetchConfig = async () => {
        try {
          const response = await fetch(`${CONFIG.BASE_IP}/api/getsensorconfig`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name: sensor.sensor }),
          });
          if (!response.ok) throw new Error("Sensor config not found");
          const data = await response.json();

          setTypes(prev => {
            if (data.type && !prev.includes(data.type)) {
              return [...prev, data.type];
            }
            return prev;
          });

          // Fill all your states from backend data
          setSelectedType(data.type || "");
          setStage(data.stage || "");
          setSpawnDate(data.spawnDate || "");
          setTempRange(data.tempRange || { low: "", high: "" });
          setHumRange(data.humRange || { low: "", high: "" });
          setCo2Range(data.co2Range || { low: "", high: "" });
          setHarvestData(data.harvest || { substrate: "", totalHarvest: "", dailyHarvest: "" });
          setInitialStage(data.stage || "");
          setInitialDailyHarvest(Number(data.harvest?.dailyHarvest || 0));

          // Determine if fetched data is empty
          const hasData =
            data.type || data.stage || data.spawnDate ||
            data.tempRange?.low || data.tempRange?.high ||
            data.humRange?.low || data.humRange?.high ||
            data.co2Range?.low || data.co2Range?.high ||
            data.harvest?.substrate || data.harvest?.totalHarvest || data.harvest?.dailyHarvest;

          // If sensor has data, disable editing by default
          setIsEditable(!hasData);

          // -------- LOAD NOTES FROM SERVER --------
          if (Array.isArray(data.notes)) {
            const mergedNotes = {};

            // Merge array of objects into a single object
            data.notes.forEach((entry) => {
              const date = Object.keys(entry)[0];
              const note = entry[date];
              mergedNotes[date] = note;
            });

            setNotes(mergedNotes);

            // Auto-select MOST RECENT note date
            const sortedDates = Object.keys(mergedNotes).sort(
              (a, b) => new Date(b) - new Date(a)
            );

            if (sortedDates.length > 0) {
              setSelectedNoteDate(sortedDates[0]);
              setNoteText(mergedNotes[sortedDates[0]]);
            }
          } else {
            // Ensure notes state is empty if none returned
            setNotes({});
          }
        } catch (error) {
          console.error("Error loading sensor config:", error);
          setIsEditable(true); // editable if fetch fails or no data
        }
      };

      fetchConfig();
    }
  }, [sensor]);

  const [isEditable, setIsEditable] = useState(true);
  const [types, setTypes] = useState(["Oyster", "Button"]);
  const [selectedType, setSelectedType] = useState("");
  const [newType, setNewType] = useState("");
  const [showAddType, setShowAddType] = useState(false);
  const [previousDaily, setPreviousDaily] = useState(0);

  const [stage, setStage] = useState("");
  const [spawnDate, setSpawnDate] = useState("");
  const [initialStage, setInitialStage] = useState("");
  const [initialDailyHarvest, setInitialDailyHarvest] = useState(0);

  const [tempRange, setTempRange] = useState({ low: "", high: "" });
  const [humRange, setHumRange] = useState({ low: "", high: "" });
  const [co2Range, setCo2Range] = useState({ low: "", high: "" });

   const [harvestData, setHarvestData] = useState({
    substrate: "",
    totalHarvest: "",
    dailyHarvest: "",
  });

  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [notes, setNotes] = useState({});
  const [selectedNoteDate, setSelectedNoteDate] = useState("");

  const openModal = () => {
    setShowModal(true);
  };

  const handleAddType = () => {
    if (newType.trim() && !types.includes(newType)) {
      setTypes([...types, newType]);
      setSelectedType(newType);
    }
    setShowAddType(false);
    setNewType("");
  };

  const handleReset = () => {
    setStage("");
    setNoteText("");
    setSelectedType(types[0]);
    setSpawnDate("");
    setTempRange({ low: "", high: "" });
    setHumRange({ low: "", high: "" });
    setCo2Range({ low: "", high: "" });
    setHarvestData({ substrate: "", totalHarvest: "", dailyHarvest: "" });
  };

  const handleSave = async () => {
    if (!sensor?.sensor) return;
    const now = new Date();
    const savedDate = now.toISOString().slice(0, 10);
    const savedTime = now.toTimeString().slice(0, 8);
    const cropAgeDays = calculateCropAgeDays(spawnDate);
    const configData = {
      type: selectedType,
      stage,
      spawnDate,
      tempRange,
      humRange,
      co2Range,
      harvest: harvestData,
      notes,
      savedDate,
      savedTime,
      cropAgeDays,
    };

    try {
      const response = await fetch(`${CONFIG.BASE_IP}/api/saveconfig`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: sensor.sensor, ...configData }),
      });
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || "Failed to save configuration.");
      }
      const data = await response.json();
      const stageChanged = String(stage || "") !== String(initialStage || "");
      const dailyHarvestValue = Number(harvestData?.dailyHarvest || 0);
      const dailyHarvestChanged = dailyHarvestValue !== Number(initialDailyHarvest || 0);

      if (stageChanged || dailyHarvestChanged) {
        try {
          const reportPayload = {
            name: sensor.sensor,
            type: selectedType,
            stage,
            spawnDate,
            substrate: harvestData.substrate,
            dailyHarvest: harvestData.dailyHarvest,
            totalHarvest: harvestData.totalHarvest,
            savedDate,
            savedTime,
            cropAgeDays,
          };
          console.log("Report data payload:", reportPayload);
          await fetch(`${CONFIG.BASE_IP}/api/reportdata`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(reportPayload),
          });
        } catch (reportError) {
          console.error("Error sending report data:", reportError);
        }
      }

      alert(data.message || "Configuration saved!");
      setInitialStage(stage || "");
      setInitialDailyHarvest(dailyHarvestValue);
    } catch (error) {
      console.error("Error saving configuration:", error);
      alert("Failed to save configuration.");
    }
  };

  const calculateCropAgeDays = (dateValue) => {
    if (!dateValue) return "";
    const spawn = new Date(dateValue);
    if (Number.isNaN(spawn.getTime())) return "";
    const today = new Date();
    const diffMs = today.getTime() - spawn.getTime();
    if (diffMs < 0) return "0";
    return String(Math.floor(diffMs / (1000 * 60 * 60 * 24)));
  };

  const handleEdit = () => {
    alert("Edit mode enabled! ✏️");
    setIsEditable(true);
  };

  if (!sensor) {
    return <h2 style={{ textAlign: "center", marginTop: "50px" }}>No sensor data found.</h2>;
  }

  return (
    <div className="room-dashboard">

      <div className="room-grid">
        {/* LEFT SECTION */}
        <div className="info-panel">
          <div className="info-card">
            <h3>🍄 Type</h3>
            <select
              value={selectedType}
              disabled={!isEditable}
              onChange={(e) =>
                e.target.value === "add_new"
                  ? setShowAddType(true)
                  : setSelectedType(e.target.value)
              }
            >
              <option value="">-- Select Type --</option>
              {types.map((type, i) => (
                <option key={i} value={type}>{type}</option>
              ))}
              <option value="add_new">➕ Add Type</option>
            </select>

            {showAddType && (
              <div className="add-type">
                <input
                  type="text"
                  placeholder="Enter new type"
                  value={newType}
                  onChange={(e) => setNewType(e.target.value)}
                />
                <button className="add-btn" onClick={handleAddType}>Add</button>
              </div>
            )}
          </div>

          <div className="info-card">
            <h3>🌱 Stage</h3>
            <select value={stage} onChange={(e) => setStage(e.target.value)}
              disabled={!isEditable}>
              <option value="">-- Select Stage --</option>
              <option>Spawn Running</option>
              <option>Vegetative</option>
              <option>Cropping Transation</option>
              <option>Cropping Pin Head</option>
              <option>Maturation</option>
              <option>Harvestation-1</option>
              <option>Rest Stage</option>
              <option>Harvestation-2</option>
            </select>
          </div>

          <div className="info-card">
            <h3>📅 Date of Spawning</h3>
            <input
              type="date"
              value={spawnDate}
              disabled={!isEditable}
              onChange={(e) => setSpawnDate(e.target.value)}
            />
          </div>
        </div>

        {/* RIGHT SECTION */}
        <div className="tolerance-panel">

          <div className="tol-card">
            <h4>🌡️ Temperature (°C)</h4>
            <div className="range">
              <p>UT</p>
              <input
                type="number"
                value={tempRange.low}
                disabled={!isEditable}
                onChange={(e) =>
                  setTempRange((prev) => ({
                    ...prev,
                    low: Number(e.target.value),
                  }))
                }
                className="tol-input"
              />
              &nbsp;–&nbsp;
              <input
                type="number"
                value={tempRange.high}
                disabled={!isEditable}
                onChange={(e) =>
                  setTempRange((prev) => ({
                    ...prev,
                    high: Number(e.target.value),
                  }))
                }
                className="tol-input"
              />
              <p>LT</p>
            </div>
          </div>

          <div className="tol-card">
            <h4>💧 Humidity (%)</h4>
            <div className="range">
              <p>UT</p>
              <input
                type="number"
                value={humRange.low}
                disabled={!isEditable}
                onChange={(e) =>
                  setHumRange((prev) => ({
                    ...prev,
                    low: Number(e.target.value),
                  }))
                }
                className="tol-input"
              />
              &nbsp;–&nbsp;
              <input
                type="number"
                value={humRange.high}
                disabled={!isEditable}
                onChange={(e) =>
                  setHumRange((prev) => ({
                    ...prev,
                    high: Number(e.target.value),
                  }))
                }
                className="tol-input"
              />
              <p>LT</p>
            </div>
          </div>

          <div className="tol-card">  
            <h4>🌿 CO₂ (ppm)</h4>
            <div className="range">
              <p>UT</p>
              <input
                type="number"
                value={co2Range.low}
                disabled={!isEditable}
                onChange={(e) =>
                  setCo2Range((prev) => ({
                    ...prev,
                    low: Number(e.target.value),
                  }))
                }
                className="tol-input"
              />
              &nbsp;–&nbsp;
              <input
                type="number"
                value={co2Range.high}
                disabled={!isEditable}
                onChange={(e) =>
                  setCo2Range((prev) => ({
                    ...prev,
                    high: Number(e.target.value),
                  }))
                }
                className="tol-input"
              />
              <p>LT</p>
            </div>
          </div>
        </div>

        {/* RIGHT: Harvest Summary */}
        <div className="harvest-panel">
          <div className="har-card">
            <h3>🌾 Total Substrate (kg)</h3>
            <input
              type="number"
              placeholder="Enter total substrate"
              value={harvestData.substrate}
              disabled={!isEditable}
              onChange={(e) =>
                setHarvestData({ ...harvestData, substrate: e.target.value })
              }
            />
          </div>

          <div className="har-card">
            <h3>🍱 Total Harvest (kg)</h3>
            <input type="number" value={harvestData.totalHarvest} readOnly />
          </div>

          <div className="har-card">
            <h3>📆 Today Harvest (kg)</h3>
            <input
              type="number"
              placeholder="Enter daily harvest"
              value={harvestData.dailyHarvest}
              disabled={!isEditable}
              onChange={(e) => {
                const newValue = Number(e.target.value || 0);
                // difference from the previous value
                const diff = newValue - previousDaily;

                // update the total automatically
                setHarvestData(prev => ({
                  ...prev,
                  totalHarvest: Number(prev.totalHarvest || 0) + diff,
                  dailyHarvest: newValue
                }));

                // store new previous value
                setPreviousDaily(newValue);
              }}
            />
          </div>
        </div>
      </div>

      <div className="button-group">
        <button className="action-btn notes" onClick={openModal}>📝 Notes</button>
        <button className="action-btn save" onClick={handleSave}>💾 Save</button>
        <button className="action-btn reset" onClick={handleReset}>🔄 Reset</button>
        <button className="action-btn edit" onClick={handleEdit}>✏️ Edit</button>
        <button className="action-btn back" onClick={() => navigate("/mushdash")}>⬅ Back</button>
      </div>

      {/* NOTES MODAL */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal notes-modal">

            {/* LEFT SIDE: DATES LIST */}
            <div className="dates-list">
              <h3>Dates</h3>

              <div className="dates-scroll">
                {Object.keys(notes).length === 0 ? (
                  <p className="no-notes">No notes yet</p>
                ) : (
                  Object.keys(notes).map((dateKey) => (
                    <button
                      key={dateKey}
                      className={`date-button ${
                        selectedNoteDate === dateKey ? "active" : ""
                      }`}
                      onClick={() => {
                        setSelectedNoteDate(dateKey);
                        setNoteText(notes[dateKey]);
                      }}
                    >
                      {dateKey}
                    </button>
                  ))
                )}
              </div>

              <button
                className="add-date-btn"
                onClick={() => {
                  const now = new Date();
                  const formatted = now.toLocaleString();
                  setSelectedNoteDate(formatted);
                  setNoteText("");
                  setNotes((prev) => ({ ...prev, [formatted]: "" }));
                }}
              >
                ✙ Add Today’s Note
              </button>
            </div>

            {/* RIGHT SIDE: NOTES AREA */}
            <div className="notes-entry">
              <h3>Notes ({selectedNoteDate || "Select a date"})</h3>

              <textarea
                rows="10"
                placeholder="Write your notes..."
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
              ></textarea>

              <div className="modal-buttons">
                <button style={{borderRadius: "25px", color: "white", border: "none",fontWeight: "bold", boxShadow: "inset 5px 5px 10px #00000029, inset -5px -5px 10px #000000b3", padding: "10px 20px"}}
                  className="modal-btn save"
                  onClick={() => {
                    if (!selectedNoteDate) {
                      alert("Please select a date or add a new one!");
                      return;
                    }
                    setNotes((prev) => ({
                      ...prev,
                      [selectedNoteDate]: noteText,
                    }));
                    alert("Note saved!");
                  }}
                >
                  Save Note
                </button>

                <button style={{borderRadius: "25px", color: "white", border: "none",fontWeight: "bold", boxShadow: "inset 5px 5px 10px #00000029, inset -5px -5px 10px #000000b3", padding: "10px 20px"}}
                  className="modal-btn back"
                  onClick={() => setShowModal(false)}
                >
                  Close
                </button>
              </div>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
