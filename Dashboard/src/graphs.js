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

const toTimeLabel = (value, index) => {
  const parsed = toEnvironmentDate(value);
  if (Number.isNaN(parsed.getTime())) {
    return `Point ${index + 1}`;
  }

  return parsed.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const toEnvironmentDate = (value) => {
  const raw = String(value || "").trim();
  if (!raw) {
    return new Date(NaN);
  }

  const direct = new Date(raw);
  if (!Number.isNaN(direct.getTime())) {
    return direct;
  }

  const match = raw.match(
    /^(\d{1,2})\/(\d{1,2})\/(\d{4}),\s*(\d{1,2}):(\d{2}):(\d{2})\s*([ap]m)$/i,
  );

  if (!match) {
    return new Date(NaN);
  }

  const [, month, day, year, hourValue, minute, second, meridiem] = match;
  let hours = Number(hourValue);

  if (meridiem.toLowerCase() === "pm" && hours !== 12) {
    hours += 12;
  } else if (meridiem.toLowerCase() === "am" && hours === 12) {
    hours = 0;
  }

  return new Date(
    Number(year),
    Number(month) - 1,
    Number(day),
    hours,
    Number(minute),
    Number(second),
  );
};

const formatRequestDate = (value) => {
  if (!value) {
    return "";
  }

  const parsed = new Date(`${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return parsed.toLocaleDateString("en-US", {
    month: "numeric",
    day: "numeric",
    year: "numeric",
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
  const weightMetrics = [
    { key: "dailyHarvest", label: "Daily Harvest", color: "#f06292", offset: -12 },
    { key: "totalHarvest", label: "Total Harvest", color: "#43a047", offset: 12 },
  ];
  const maxWeightValue = Math.max(
    ...data.flatMap((entry) => weightMetrics.map((metric) => entry[metric.key])),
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
  const weightTicks = Array.from({ length: 5 }, (_, index) => (index / 4) * maxWeightValue);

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

        {weightTicks.map((tick) => {
          const y = top + plotHeight - (tick / maxWeightValue) * plotHeight;
          return (
            <text
              key={`weight-${tick}`}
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

        {weightMetrics.map((metric) =>
          stageLinePoints.map((point) => {
            const value = point[metric.key];
            const barHeight = (value / maxWeightValue) * plotHeight;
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
        {weightMetrics.map((metric) => (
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

const EnvironmentChart = ({ data }) => {
  if (data.length === 0) {
    return <p className="graph-empty-message">No temperature, humidity, or CO2 data available for this room yet.</p>;
  }

  const width = Math.max(860, data.length * 110 + 220);
  const height = 420;
  const left = 80;
  const right = 40;
  const top = 36;
  const bottom = 90;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const slotWidth = plotWidth / Math.max(data.length - 1, 1);
  const primaryMetrics = [
    { key: "temperature", label: "Temperature", color: "#ef6c00", unit: "C" },
    { key: "humidity", label: "Humidity", color: "#00897b", unit: "%" },
  ];
  const secondaryMetric = { key: "co2", label: "CO2", color: "#3949ab", unit: "ppm" };
  const primaryValues = data.flatMap((entry) =>
    primaryMetrics
      .map((metric) => parseMetric(entry[metric.key]))
      .filter((value) => Number.isFinite(value)),
  );
  const secondaryValues = data
    .map((entry) => parseMetric(entry[secondaryMetric.key]))
    .filter((value) => Number.isFinite(value));
  const primaryMinValue = primaryValues.length > 0 ? Math.min(...primaryValues) : 0;
  const primaryMaxValue = primaryValues.length > 0 ? Math.max(...primaryValues) : 1;
  const primaryRange = primaryMaxValue - primaryMinValue || 1;
  const primaryTicks = Array.from(
    { length: 5 },
    (_, index) => primaryMinValue + (index / 4) * primaryRange,
  );
  const secondaryMinValue = secondaryValues.length > 0 ? Math.min(...secondaryValues) : 0;
  const secondaryMaxValue = secondaryValues.length > 0 ? Math.max(...secondaryValues) : 1;
  const secondaryRange = secondaryMaxValue - secondaryMinValue || 1;
  const secondaryTicks = Array.from(
    { length: 5 },
    (_, index) => secondaryMinValue + (index / 4) * secondaryRange,
  );

  const primaryLines = primaryMetrics.map((metric) => {
    const points = data.map((entry, index) => {
      const value = parseMetric(entry[metric.key]);
      const x = left + index * slotWidth;
      const y =
        top + plotHeight - ((value - primaryMinValue) / primaryRange) * plotHeight;

      return {
        x,
        y,
        value,
      };
    });

    return {
      ...metric,
      points,
      path: points
        .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
        .join(" "),
    };
  });

  const secondaryLine = {
    ...secondaryMetric,
    points: data.map((entry, index) => {
      const value = parseMetric(entry[secondaryMetric.key]);
      const x = left + index * slotWidth;
      const y =
        top + plotHeight - ((value - secondaryMinValue) / secondaryRange) * plotHeight;

      return {
        x,
        y,
        value,
      };
    }),
  };
  secondaryLine.path = secondaryLine.points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
    .join(" ");

  return (
    <div className="graph-scroll-wrap">
      <svg
        className="graph-svg"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Temperature, humidity, and CO2 chart"
      >
        <rect x="0" y="0" width={width} height={height} rx="18" className="graph-card-bg" />

        {primaryTicks.map((tick) => {
          const y = top + plotHeight - ((tick - primaryMinValue) / primaryRange) * plotHeight;
          return (
            <g key={`tick-${tick}`}>
              <line x1={left} y1={y} x2={width - right} y2={y} className="graph-grid-line" />
              <text x={left - 12} y={y + 4} textAnchor="end" className="graph-axis-label">
                {formatMetric(tick)}
              </text>
            </g>
          );
        })}

        {secondaryTicks.map((tick) => {
          const y =
            top + plotHeight - ((tick - secondaryMinValue) / secondaryRange) * plotHeight;
          return (
            <text
              key={`secondary-tick-${tick}`}
              x={width - right + 10}
              y={y + 4}
              textAnchor="start"
              className="graph-axis-label"
            >
              {formatMetric(tick)}
            </text>
          );
        })}

        {data.map((entry, index) => {
          const x = left + index * slotWidth;
          return (
            <g key={`${entry.savedAt}-${index}`}>
              <line
                x1={x}
                y1={top}
                x2={x}
                y2={top + plotHeight}
                className="graph-grid-line-light"
              />
              <text x={x} y={height - 18} textAnchor="middle" className="graph-axis-label">
                {entry.label}
              </text>
            </g>
          );
        })}

        {primaryLines.map((metric) => (
          <g key={metric.key}>
            <path
              d={metric.path}
              fill="none"
              stroke={metric.color}
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {metric.points.map((point, index) => (
              <g key={`${metric.key}-${index}`}>
                <circle cx={point.x} cy={point.y} r="5" fill={metric.color} />
                <title>{`${metric.label}: ${formatMetric(point.value)} ${metric.unit}`}</title>
              </g>
            ))}
          </g>
        ))}

        <g key={secondaryLine.key}>
          <path
            d={secondaryLine.path}
            fill="none"
            stroke={secondaryLine.color}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {secondaryLine.points.map((point, index) => (
            <g key={`${secondaryLine.key}-${index}`}>
              <circle cx={point.x} cy={point.y} r="5" fill={secondaryLine.color} />
              <title>{`${secondaryLine.label}: ${formatMetric(point.value)} ${secondaryLine.unit}`}</title>
            </g>
          ))}
        </g>
      </svg>

      <div className="graph-legend">
        {[...primaryMetrics, secondaryMetric].map((metric) => (
          <span key={metric.key} className="graph-legend-item">
            <span className="graph-legend-swatch" style={{ backgroundColor: metric.color }} />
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
  const [sensors, setSensors] = useState([]);
  const [selectedGatewayImei, setSelectedGatewayImei] = useState("");
  const [reports, setReports] = useState([]);
  const [environmentReadings, setEnvironmentReadings] = useState([]);
  const [selectedSensorName, setSelectedSensorName] = useState("");
  const [selectedGraphDate, setSelectedGraphDate] = useState("");
  const [loadingGateways, setLoadingGateways] = useState(false);
  const [loadingSensors, setLoadingSensors] = useState(false);
  const [loadingReports, setLoadingReports] = useState(false);
  const [loadingEnvironment, setLoadingEnvironment] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [reportErrorMessage, setReportErrorMessage] = useState("");
  const [environmentErrorMessage, setEnvironmentErrorMessage] = useState("");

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

    if (!selectedGatewayImei) {
      setSensors([]);
      setSelectedSensorName("");
      return () => {
        isMounted = false;
      };
    }

    const fetchSensors = async () => {
      setLoadingSensors(true);

      try {
        const response = await fetch(`${CONFIG.BASE_IP}/api/sensors/by-gateway`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ imei: selectedGatewayImei }),
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data?.message || "Failed to fetch rooms");
        }

        if (!isMounted) {
          return;
        }

        setSensors(Array.isArray(data?.sensors) ? data.sensors : []);
      } catch (_error) {
        if (isMounted) {
          setSensors([]);
        }
      } finally {
        if (isMounted) {
          setLoadingSensors(false);
        }
      }
    };

    fetchSensors();

    return () => {
      isMounted = false;
    };
  }, [selectedGatewayImei]);

  useEffect(() => {
    let isMounted = true;

    if (!email || !selectedGatewayImei) {
      setReports([]);
      setReportErrorMessage("");
      return () => {
        isMounted = false;
      };
    }

    const fetchReports = async () => {
      setLoadingReports(true);
      setReportErrorMessage("");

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
          setReportErrorMessage("Unable to load room report graph data");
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
    sensors.forEach((sensor) => {
      const name = String(sensor?.sensor || sensor?.name || "").trim();
      if (name) {
        uniqueNames.add(name);
      }
    });
    reports.forEach((report) => {
      const name = String(report?.name || report?.roomName || "").trim();
      if (name) {
        uniqueNames.add(name);
      }
    });
    return Array.from(uniqueNames).sort((a, b) => a.localeCompare(b));
  }, [reports, sensors]);

  useEffect(() => {
    setSelectedSensorName((current) =>
      current && sensorNames.includes(current) ? current : sensorNames[0] || "",
    );
  }, [sensorNames]);

  useEffect(() => {
    let isMounted = true;

    if (!selectedGatewayImei || !selectedSensorName || !selectedGraphDate) {
      setEnvironmentReadings([]);
      setEnvironmentErrorMessage("");
      return () => {
        isMounted = false;
      };
    }

    const fetchEnvironmentGraph = async () => {
      setLoadingEnvironment(true);
      setEnvironmentErrorMessage("");

      try {
        const response = await fetch(`${CONFIG.BASE_IP}/api/graphdata`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imei: selectedGatewayImei,
            name: selectedSensorName,
            date: formatRequestDate(selectedGraphDate),
          }),
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data?.message || "Failed to fetch environment graph data");
        }

        if (!isMounted) {
          return;
        }

        setEnvironmentReadings(Array.isArray(data?.points) ? data.points : []);
      } catch (_error) {
        if (isMounted) {
          setEnvironmentReadings([]);
          setEnvironmentErrorMessage("Unable to load temperature, humidity, and CO2 graph data");
        }
      } finally {
        if (isMounted) {
          setLoadingEnvironment(false);
        }
      }
    };

    fetchEnvironmentGraph();

    return () => {
      isMounted = false;
    };
  }, [selectedGatewayImei, selectedSensorName, selectedGraphDate]);

  const selectedSensorReports = useMemo(() => {
    return reports
      .filter(
        (report) =>
          String(report?.name || report?.roomName || "").trim() === selectedSensorName,
      )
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

  const environmentTimeline = useMemo(() => {
    return environmentReadings
      .map((entry) => ({
        ...entry,
        _parsedDate: toEnvironmentDate(entry.datetime || entry.savedAt),
        temperature: parseMetric(entry.temperature),
        humidity: parseMetric(entry.humidity),
        co2: parseMetric(entry.co2),
      }))
      .sort((a, b) => {
        const aTime = a._parsedDate.getTime();
        const bTime = b._parsedDate.getTime();

        if (Number.isNaN(aTime) && Number.isNaN(bTime)) return 0;
        if (Number.isNaN(aTime)) return 1;
        if (Number.isNaN(bTime)) return -1;
        return aTime - bTime;
      })
      .map((entry, index) => ({
        ...entry,
        label: toTimeLabel(entry.datetime || entry.savedAt, index),
      }));
  }, [environmentReadings]);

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
            disabled={loadingSensors || sensorNames.length === 0}
          >
            <option value="">
              {loadingSensors ? "Loading rooms..." : "Select room"}
            </option>
            {sensorNames.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>

        <div className="graphs-control">
          <label htmlFor="graph-date-select">Date</label>
          <input
            id="graph-date-select"
            type="date"
            value={selectedGraphDate}
            onChange={(e) => setSelectedGraphDate(e.target.value)}
            disabled={loadingEnvironment || !selectedSensorName}
          />
        </div>
      </div>

      {errorMessage && <p className="graphs-error">{errorMessage}</p>}
      {!errorMessage && reportErrorMessage && (
        <p className="graphs-error">{reportErrorMessage}</p>
      )}
      {!errorMessage && environmentErrorMessage && (
        <p className="graphs-error">{environmentErrorMessage}</p>
      )}

      {!errorMessage && !loadingSensors && selectedGatewayImei && sensorNames.length === 0 && (
        <p className="graph-empty-message">No report history found for this gateway yet.</p>
      )}

      {!errorMessage && selectedSensorName && (
        <>
          {!reportErrorMessage && (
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
          )}

          <section className="graph-panel">
            <div className="graph-panel-header">
              <h2>Environment Graph</h2>
              <p>Shows temperature, humidity, and CO2 trends for the selected room.</p>
            </div>
            {loadingEnvironment ? (
              <p className="graph-empty-message">Loading environment graph...</p>
            ) : (
              <EnvironmentChart data={environmentTimeline} />
            )}
          </section>
        </>
      )}
    </div>
  );
}
