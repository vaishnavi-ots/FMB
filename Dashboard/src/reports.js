import React, { useEffect, useState } from "react";
import CONFIG from "./config";

export default function Reports() {
  const email = localStorage.getItem("loggedInEmail") || "";
  const [gateways, setGateways] = useState([]);
  const [loadingGateways, setLoadingGateways] = useState(false);
  const [gatewayError, setGatewayError] = useState("");
  const [selectedGatewayImei, setSelectedGatewayImei] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState("");
  const [reportRows, setReportRows] = useState([]);
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    let isMounted = true;

    if (!email) {
      setGatewayError("User session not found. Please login again.");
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

        setGateways(Array.isArray(data?.gateways) ? data.gateways : []);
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
  }, [email]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!email) {
      alert("User session not found. Please login again.");
      return;
    }
    if (!selectedGatewayImei) {
      alert("Please select a gateway");
      return;
    }
    if (!selectedDate) {
      alert("Please select a date");
      return;
    }

    setReportLoading(true);
    setReportError("");
    setReportRows([]);
    setHasSearched(true);

    try {
      const response = await fetch(`${CONFIG.BASE_IP}/api/getreports`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          gatewayImei: selectedGatewayImei,
          date: selectedDate,
        }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || "Failed to fetch reports");
      }

      console.log("getreports response:", data);
      setReportRows(Array.isArray(data?.reports) ? data.reports : []);
    } catch (_error) {
      setReportError("Unable to fetch reports");
    } finally {
      setReportLoading(false);
    }
  };

  return (
    <div style={{ padding: "16px" }}>
      <h2>Reports</h2>
      <p>Please select a gateway and date to view reports.</p>
      <form
        onSubmit={handleSubmit}
        style={{ display: "grid", gap: "12px", maxWidth: "420px" }}
      >
        <label style={{ display: "grid", gap: "6px" }}>
          <span>Gateway</span>
          <select
            value={selectedGatewayImei}
            onChange={(e) => setSelectedGatewayImei(e.target.value)}
            disabled={loadingGateways || Boolean(gatewayError) || reportLoading}
          >
            <option value="">
              {loadingGateways
                ? "Loading gateways..."
                : gatewayError || "Select gateway"}
            </option>
            {!loadingGateways &&
              !gatewayError &&
              gateways.map((gw, index) => (
                <option key={`${gw.imei}-${index}`} value={gw.imei}>
                  {gw.name || gw.imei}
                </option>
              ))}
          </select>
        </label>
        <label style={{ display: "grid", gap: "6px" }}>
          <span>Date</span>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            disabled={reportLoading}
          />
        </label>
        <button type="submit" className="l1" disabled={reportLoading}>
          {reportLoading ? "Loading..." : "Get Reports"}
        </button>
      </form>

      {reportError && <p style={{ color: "#b00020" }}>{reportError}</p>}

      {hasSearched && !reportLoading && reportRows.length === 0 && (
        <p style={{ marginTop: "12px" }}>
          No reports found for the selected date.
        </p>
      )}

      {reportRows.length > 0 && (
        <div style={{ marginTop: "16px", overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th style={{ textAlign: "left", borderBottom: "1px solid #ccc", padding: "8px" }}>
                  Room Name
                </th>
                <th style={{ textAlign: "left", borderBottom: "1px solid #ccc", padding: "8px" }}>
                  Type
                </th>
                <th style={{ textAlign: "left", borderBottom: "1px solid #ccc", padding: "8px" }}>
                  Spawn Date
                </th>
                <th style={{ textAlign: "left", borderBottom: "1px solid #ccc", padding: "8px" }}>
                  Stage
                </th>
                <th style={{ textAlign: "left", borderBottom: "1px solid #ccc", padding: "8px" }}>
                  Daily Harvest
                </th>
                <th style={{ textAlign: "left", borderBottom: "1px solid #ccc", padding: "8px" }}>
                  Total Harvest
                </th>
                <th style={{ textAlign: "left", borderBottom: "1px solid #ccc", padding: "8px" }}>
                  Total Substrate
                </th>
              </tr>
            </thead>
            <tbody>
              {reportRows.map((row, index) => (
                <tr key={`${row.roomName}-${index}`}>
                  <td style={{ padding: "8px", borderBottom: "1px solid #eee" }}>
                    {row.roomName || "—"}
                  </td>
                  <td style={{ padding: "8px", borderBottom: "1px solid #eee" }}>
                    {row.type || "—"}
                  </td>
                  <td style={{ padding: "8px", borderBottom: "1px solid #eee" }}>
                    {row.spawnDate || "—"}
                  </td>
                  <td style={{ padding: "8px", borderBottom: "1px solid #eee" }}>
                    {row.stage || "—"}
                  </td>
                  <td style={{ padding: "8px", borderBottom: "1px solid #eee" }}>
                    {row.dailyHarvest || "—"}
                  </td>
                  <td style={{ padding: "8px", borderBottom: "1px solid #eee" }}>
                    {row.totalHarvest || "—"}
                  </td>
                  <td style={{ padding: "8px", borderBottom: "1px solid #eee" }}>
                    {row.totalSubstrate || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
