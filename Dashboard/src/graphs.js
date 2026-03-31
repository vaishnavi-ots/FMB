import React, { useEffect, useMemo, useState } from "react";
import CONFIG from "./config";

const STAGE_ORDER = [
  "Spawn Running",
  "Vegetative",
  "Cropping Transation",
  "Cropping Pin Head",
  "Maturation",
  "Harvestation-1",
  "Rest Stage",
  "Harvestation-2",
];

const STAGE_TO_VALUE = STAGE_ORDER.reduce((acc, stage, index) => {
  acc[stage] = index + 1;
  return acc;
}, {});

const toTimelineDate = (entry) => {
  const date = String(entry?.savedDate || "").trim();
  const time = String(entry?.savedTime || "").trim();
  if (!date) {
    return null;
  }

  const iso = `${date}T${time || "00:00:00"}`;
  const parsed = new Date(iso);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const parseMetric = (value) => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  const match = String(value ?? "")
    .replace(/,/g, "")
    .match(/-?\d+(\.\d+)?/);

  return match ? Number(match[0]) : 0;
};

const formatMetric = (value) => {
  if (!Number.isFinite(value)) {
    return "0";
  }

  return Number.isInteger(value) ? String(value) : value.toFixed(1);
};

const toDateLabel = (entry, index) => {
  const rawDate = String(entry?.savedDate || "").trim();
  if (!rawDate) {
    return `Point ${index + 1}`;
  }

  const parsed = toTimelineDate(entry);
  if (!parsed) {
    return rawDate;
  }

  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
  });
};

const ConsolidatedReportsChart = ({ data }) => {
  if (data.length === 0) {
    return <p className="graph-empty-message">No graph data available for this room yet.</p>;
  }

  const width = Math.max(860, data.length * 110 + 220);
  const height = 420;
  const left = 120;
  const right = 80;
  const top = 36;
  const bottom = 90;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const slotWidth = plotWidth / Math.max(data.length, 1);
  const maxMetricValue = Math.max(
    ...data.flatMap((entry) => [entry.dailyHarvest, entry.totalHarvest, entry.substrate]),
    1,
  );
  const stageLinePoints = data.map((entry, index) => {
    const x = left + index * slotWidth + slotWidth / 2;
    const y =
      top + plotHeight - ((entry.stageValue - 1) / (STAGE_ORDER.length - 1 || 1)) * plotHeight;

    return {
      ...entry,
      x,
      y,
    };
  });
  const barWidth = Math.max(10, Math.min(18, slotWidth * 0.16));
  const barOffset = barWidth + 6;
  const stagePath = stageLinePoints
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
    .join(" ");
  const metricTicks = Array.from({ length: 5 }, (_, index) => (index / 4) * maxMetricValue);
  const metrics = [
    { key: "dailyHarvest", label: "Daily Harvest", color: "#f06292", offset: -barOffset },
    { key: "totalHarvest", label: "Total Harvest", color: "#43a047", offset: 0 },
    { key: "substrate", label: "Total Substrate", color: "#1e88e5", offset: barOffset },
  ];

  return (
    <div className="graph-scroll-wrap">
      <svg
        className="graph-svg"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Combined reports chart"
      >
        <rect x="0" y="0" width={width} height={height} rx="18" className="graph-card-bg" />

        {STAGE_ORDER.map((stage, index) => {
          const y = top + plotHeight - (index / (STAGE_ORDER.length - 1 || 1)) * plotHeight;
          return (
            <g key={stage}>
              <line x1={left} y1={y} x2={width - right} y2={y} className="graph-grid-line" />
              <text x={left - 12} y={y + 4} textAnchor="end" className="graph-axis-label">
                {stage}
              </text>
            </g>
          );
        })}

        {metricTicks.map((tick) => {
          const y = top + plotHeight - (tick / maxMetricValue) * plotHeight;
          return (
            <text
              key={`metric-${tick}`}
              x={width - right + 10}
              y={y + 4}
              textAnchor="start"
              className="graph-axis-label"
            >
              {formatMetric(tick)}
            </text>
          );
        })}

        {stageLinePoints.map((point) => (
          <g key={`${point.savedDate}-${point.savedTime}-${point.index}`}>
            <line
              x1={point.x}
              y1={top}
              x2={point.x}
              y2={top + plotHeight}
              className="graph-grid-line-light"
            />
            <text
              x={point.x}
              y={height - 18}
              textAnchor="middle"
              className="graph-axis-label"
            >
              {point.label}
            </text>
          </g>
        ))}

        {metrics.map((metric) =>
          stageLinePoints.map((point) => {
            const value = point[metric.key];
            const barHeight = (value / maxMetricValue) * plotHeight;
            const x = point.x + metric.offset - barWidth / 2;
            const y = top + plotHeight - barHeight;

            return (
              <g key={`${point.index}-${metric.key}`}>
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={Math.max(barHeight, value > 0 ? 6 : 0)}
                  rx="6"
                  fill={metric.color}
                  opacity="0.88"
                />
                <title>{`${metric.label}: ${formatMetric(value)}`}</title>
              </g>
            );
          }),
        )}

        <path d={stagePath} className="graph-stage-line" />

        {stageLinePoints.map((point) => (
          <g key={`${point.index}-stage`}>
            <circle cx={point.x} cy={point.y} r="5.5" className="graph-stage-point" />
            <title>{`${point.stage} | ${point.savedDate || ""} ${point.savedTime || ""}`}</title>
          </g>
        ))}
      </svg>

      <div className="graph-legend">
        <span className="graph-legend-item">
          <span className="graph-legend-swatch graph-legend-swatch-stage" />
          Stage
        </span>
        {metrics.map((metric) => (
          <span key={metric.key} className="graph-legend-item">
            <span
              className="graph-legend-swatch"
              style={{ backgroundColor: metric.color }}
            />
            {metric.label}
          </span>
        ))}
      </div>
    </div>
  );
};

export default function Graphs() {
  const email = localStorage.getItem("loggedInEmail") || "";
  const [gateways, setGateways] = useState([]);
  const [selectedGatewayImei, setSelectedGatewayImei] = useState("");
  const [reports, setReports] = useState([]);
  const [selectedSensorName, setSelectedSensorName] = useState("");
  const [loadingGateways, setLoadingGateways] = useState(false);
  const [loadingReports, setLoadingReports] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let isMounted = true;

    if (!email) {
      setErrorMessage("User session not found. Please login again.");
      return () => {
        isMounted = false;
      };
    }

    const fetchGateways = async () => {
      setLoadingGateways(true);
      setErrorMessage("");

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

        const fetchedGateways = Array.isArray(data?.gateways) ? data.gateways : [];
        setGateways(fetchedGateways);
        setSelectedGatewayImei((current) => current || fetchedGateways[0]?.imei || "");
      } catch (_error) {
        if (isMounted) {
          setErrorMessage("Unable to load gateways");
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

  useEffect(() => {
    let isMounted = true;

    if (!email || !selectedGatewayImei) {
      setReports([]);
      setSelectedSensorName("");
      return () => {
        isMounted = false;
      };
    }

    const fetchReports = async () => {
      setLoadingReports(true);
      setErrorMessage("");

      try {
        const response = await fetch(`${CONFIG.BASE_IP}/api/getreports`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email,
            gatewayImei: selectedGatewayImei,
          }),
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data?.message || "Failed to fetch graph data");
        }

        if (!isMounted) {
          return;
        }

        const fetchedReports = Array.isArray(data?.reports) ? data.reports : [];
        setReports(fetchedReports);
      } catch (_error) {
        if (isMounted) {
          setErrorMessage("Unable to load graph data");
          setReports([]);
        }
      } finally {
        if (isMounted) {
          setLoadingReports(false);
        }
      }
    };

    fetchReports();

    return () => {
      isMounted = false;
    };
  }, [email, selectedGatewayImei]);

  const sensorNames = useMemo(() => {
    const uniqueNames = new Set();
    reports.forEach((report) => {
      const name = String(report?.name || "").trim();
      if (name) {
        uniqueNames.add(name);
      }
    });
    return Array.from(uniqueNames).sort((a, b) => a.localeCompare(b));
  }, [reports]);

  useEffect(() => {
    setSelectedSensorName((current) =>
      current && sensorNames.includes(current) ? current : sensorNames[0] || "",
    );
  }, [sensorNames]);

  const selectedSensorReports = useMemo(() => {
    return reports
      .filter((report) => String(report?.name || "").trim() === selectedSensorName)
      .slice()
      .sort((a, b) => {
        const aDate = toTimelineDate(a);
        const bDate = toTimelineDate(b);
        if (aDate && bDate) {
          return aDate - bDate;
        }
        if (aDate) return -1;
        if (bDate) return 1;
        return 0;
      });
  }, [reports, selectedSensorName]);

  const stageTimeline = useMemo(() => {
    return selectedSensorReports
      .map((entry, index) => {
        const stage = String(entry?.stage || "").trim();
        const stageValue = STAGE_TO_VALUE[stage];

        if (!stageValue) {
          return null;
        }

        return {
          index,
          stage,
          stageValue,
          savedDate: entry.savedDate || "",
          savedTime: entry.savedTime || "",
          label: toDateLabel(entry, index),
          dailyHarvest: parseMetric(entry.dailyHarvest),
          totalHarvest: parseMetric(entry.totalHarvest),
          substrate: parseMetric(entry.substrate),
          cropAgeDays: entry.cropAgeDays || "",
        };
      })
      .filter(Boolean);
  }, [selectedSensorReports]);

  const selectedRoomSummary = useMemo(() => {
    const latestReport = selectedSensorReports[selectedSensorReports.length - 1];

    if (!latestReport) {
      return [];
    }

    return [
      { label: "Type", value: latestReport.type || "-" },
      { label: "Spawn Date", value: latestReport.spawnDate || "-" },
      { label: "Current Stage", value: latestReport.stage || "-" },
      { label: "Crop Age", value: latestReport.cropAgeDays || "-" },
    ];
  }, [selectedSensorReports]);

  return (
    <div className="graphs-page">
      <div className="graphs-toolbar">
        <div className="graphs-control">
          <label htmlFor="graph-gateway-select">Gateway</label>
          <select
            id="graph-gateway-select"
            value={selectedGatewayImei}
            onChange={(e) => setSelectedGatewayImei(e.target.value)}
            disabled={loadingGateways || loadingReports || gateways.length === 0}
          >
            <option value="">
              {loadingGateways ? "Loading gateways..." : "Select gateway"}
            </option>
            {gateways.map((gateway, index) => (
              <option key={`${gateway.imei}-${index}`} value={gateway.imei}>
                {gateway.name || gateway.imei}
              </option>
            ))}
          </select>
        </div>

        <div className="graphs-control">
          <label htmlFor="graph-sensor-select">Room</label>
          <select
            id="graph-sensor-select"
            value={selectedSensorName}
            onChange={(e) => setSelectedSensorName(e.target.value)}
            disabled={loadingReports || sensorNames.length === 0}
          >
            <option value="">
              {loadingReports ? "Loading rooms..." : "Select room"}
            </option>
            {sensorNames.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {errorMessage && <p className="graphs-error">{errorMessage}</p>}

      {!errorMessage && !loadingReports && selectedGatewayImei && sensorNames.length === 0 && (
        <p className="graph-empty-message">No report history found for this gateway yet.</p>
      )}

      {!errorMessage && selectedSensorName && (
        <>
          <section className="graph-panel">
            <div className="graph-panel-header">
              <h2>Room Report Graph</h2>
              <p>Shows stage progression and all report quantities together in one graph.</p>
            </div>
            {selectedRoomSummary.length > 0 && (
              <div className="graph-summary-grid">
                {selectedRoomSummary.map((item) => (
                  <div key={item.label} className="graph-summary-card">
                    <span>{item.label}</span>
                    <strong>{item.value}</strong>
                  </div>
                ))}
              </div>
            )}
            <ConsolidatedReportsChart data={stageTimeline} />
          </section>
        </>
      )}
    </div>
  );
}
