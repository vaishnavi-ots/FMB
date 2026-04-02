import express from "express";
import cors from "cors";
import { MongoClient } from "mongodb";

const app = express();
const client = new MongoClient("mongodb://148.135.137.244:26045/");

// Middleware to parse JSON body
app.use(cors());
app.use(express.json());
const gateways = [
  { name: "Gateway Alpha", imei: "356789012345678" },
  { name: "Gateway Beta", imei: "356789098765432" },
  { name: "Gateway Gamma", imei: "356789011122233" },
];
const userGatewayAssignments = {
  "user@example.com": ["356789098765432"],
  "phoneuser@example.com": ["356789012345678"],
  "mushuser@example.com": ["356789012345678", "356789011122233"],
};
const gatewaySensorAssignments = {
  356789012345678: [
    { sensor: "Room 1", temp: 24, hum: 78, co2: 560, type: "Oyster" },
    { sensor: "Room 2", temp: 23, hum: 74, co2: 545, type: "Button" },
    { sensor: "Room 3", temp: 24, hum: 78, co2: 560, type: "Oyster" },
    { sensor: "Room 4", temp: 23, hum: 74, co2: 545, type: "Button" },
    { sensor: "Room 5", temp: 23, hum: 74, co2: 545, type: "Button" },
    { sensor: "Room 6", temp: 23, hum: 74, co2: 545, type: "Button" },
  ],
  356789098765432: [
    { sensor: "Room 3", temp: 25, hum: 76, co2: 590, type: "Chestnut", pressure: 1014,},
  ],
  356789011122233: [
    { sensor: "Room 4", temp: 22, hum: 72, co2: 530, type: "Oyster", pressure: 1010, },
    { sensor: "Room 5", temp: 24, hum: 75, co2: 575, type: "Button", pressure: 1012, },
  ],
};

// Temporary mock user
const users = [
  {
    email: "user@example.com",
    username: "user@example.com",
    phone: "9876543201",
    password: "1234",
    mushroom: true,
    poly: false,
  },
  {
    email: "phoneuser@example.com",
    phone: "9876543210",
    username: "9876543210",
    password: "9999",
    mushroom: true,
    poly: false,
  },
  {
    username: "mushuser",
    email: "mushuser@example.com",
    phone: "9876543222",
    password: "abcd",
    mushroom: true,
    poly: false,
  },
];

const toBoolean = (value) => {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") return value.toLowerCase() === "true";
  if (typeof value === "number") return value === 1;
  return false;
};

app.post("/api/login", (req, res) => {
  const { loginType, identifier, password } = req.body;

  const user = users.find(
    (u) => u[loginType] === identifier && u.password === password,
  );

  if (user) {
    const username = user.username || identifier;
    const email = user.email || "";
    const mushroom = toBoolean(user.mushroom);
    const poly = toBoolean(user.poly);
    return res.json({
      success: true,
      message: "Login successful!",
      username,
      email,
      mushroom,
      poly,
    });
  } else {
    return res
      .status(401)
      .json({ success: false, message: "Invalid credentials" });
  }
});

app.post("/api/register", (req, res) => {
  const { username, email, phone, password, mushroom, poly } = req.body;
  const mushroomValue = toBoolean(mushroom);
  const polyValue = toBoolean(poly);

  // store in memory
  users.push({
    username,
    email,
    phone,
    password,
    mushroom: mushroomValue,
    poly: polyValue,
  });

  return res.json({
    success: true,
    message: "Registration successful!",
    mushroom: mushroomValue,
    poly: polyValue,
  });
});

app.post("/api/user/profile", (req, res) => {
  const { email } = req.body;
  console.log(req.body);
  const user = users.find((u) => u.email === email);

  if (!user) {
    return res.status(404).json({ success: false, message: "User not found" });
  }

  return res.json({
    success: true,
    user: {
      username: user.username || "",
      email: user.email || "",
      phone: user.phone || "",
      password: user.password || "",
      mushroom: toBoolean(user.mushroom),
      poly: toBoolean(user.poly),
    },
  });
});

app.post("/api/user/update", (req, res) => {
  const { username, email, phone, password, mushroom, poly } = req.body;
  const mushroomValue = toBoolean(mushroom);
  const polyValue = toBoolean(poly);
  const userIndex = users.findIndex((u) => u.email === email);
  const safeEmail = email || "";

  if (userIndex === -1) {
    users.push({
      username,
      email: safeEmail,
      phone,
      password,
      mushroom: mushroomValue,
      poly: polyValue,
    });
  } else {
    users[userIndex] = {
      ...users[userIndex],
      username,
      email: users[userIndex].email,
      phone,
      password,
      mushroom: mushroomValue,
      poly: polyValue,
    };
  }

  return res.json({
    success: true,
    message: "Profile updated successfully",
    mushroom: mushroomValue,
    poly: polyValue,
  });
});

app.get("/api/sensors", async (req, res) => {
  const query = await client
    .db("FMB")
    .collection("data")
    .findOne({}, { sort: { _id: -1 } });
  res.json(query.data);
});

app.post("/api/gateways/by-user", (req, res) => {
  const { email } = req.body;
  const safeEmail = email || "";
  const assignedImeis = userGatewayAssignments[safeEmail] || [];
  const assignedGateways = gateways.filter((gateway) =>
    assignedImeis.includes(gateway.imei),
  );

  return res.json({
    email: safeEmail,
    count: assignedGateways.length,
    gateways: assignedGateways,
  });
});

app.post("/api/gateways/add", (req, res) => {
  const { email, name, imei } = req.body;
  const safeEmail = String(email || "").trim();
  const trimmedName = String(name || "").trim();
  const trimmedImei = String(imei || "").trim();
  const existingGateway = gateways.find(
    (gateway) => gateway.imei === trimmedImei,
  );

  if (!existingGateway) {
    gateways.push({ name: trimmedName, imei: trimmedImei });
  }

  const assignmentKey = safeEmail;
  const assignedImeis = userGatewayAssignments[assignmentKey] || [];
  if (!assignedImeis.includes(trimmedImei)) {
    userGatewayAssignments[assignmentKey] = [...assignedImeis, trimmedImei];
  }

  const assignedGateways = gateways.filter((gateway) =>
    (userGatewayAssignments[assignmentKey] || []).includes(gateway.imei),
  );
  console.log(assignedGateways);
  return res.json({
    success: true,
    message: "Gateway added successfully",
    email: safeEmail,
    gateway: { name: trimmedName, imei: trimmedImei },
    gateways: assignedGateways,
  });
});

app.post("/api/sensors/by-gateway", (req, res) => {
  const { imei } = req.body;
  const sensors = gatewaySensorAssignments[imei] || [];
  return res.json({
    success: true,
    imei,
    count: sensors.length,
    sensors,
  });
});

app.post("/api/sensors/rename", (req, res) => {
  const gatewayImei = String(
    req.body?.gatewayImei || req.body?.imei || "",
  ).trim();
  const oldSensorName = String(req.body?.oldSensorName || "").trim();
  const newSensorName = String(req.body?.newSensorName || "").trim();

  if (!gatewayImei || !oldSensorName || !newSensorName) {
    return res.status(400).json({
      success: false,
      message: "gatewayImei, oldSensorName and newSensorName are required",
    });
  }

  const sensors = gatewaySensorAssignments[gatewayImei];
  if (!Array.isArray(sensors)) {
    return res.status(404).json({
      success: false,
      message: "Gateway not found",
    });
  }

  const duplicateName = sensors.some(
    (sensor) =>
      sensor.sensor === newSensorName && sensor.sensor !== oldSensorName,
  );
  if (duplicateName) {
    return res.status(409).json({
      success: false,
      message: "A room with this name already exists in this gateway",
    });
  }

  const sensorIndex = sensors.findIndex(
    (sensor) => sensor.sensor === oldSensorName,
  );
  if (sensorIndex === -1) {
    return res.status(404).json({
      success: false,
      message: "Room not found in this gateway",
    });
  }

  sensors[sensorIndex] = {
    ...sensors[sensorIndex],
    sensor: newSensorName,
  };

  if (sensorConfigs[oldSensorName] && oldSensorName !== newSensorName) {
    sensorConfigs[newSensorName] = sensorConfigs[oldSensorName];
    delete sensorConfigs[oldSensorName];
  }

  return res.json({
    success: true,
    message: "Room renamed successfully",
    gateway: { imei: gatewayImei },
    sensor: sensors[sensorIndex],
    sensors,
  });
});

const sensorConfigs = {
  "Room 1": {
    type: "Oyster",
    stage: "Vegetative",
    spawnDate: "2025-11-14",
    tempRange: { low: "20", high: "40" },
    humRange: { low: "50", high: "80" },
    co2Range: { low: "444", high: "555" },
    harvest: { substrate: "80", totalHarvest: "60", dailyHarvest: "10" },
    notes: [
      { "11/18/2025, 5:05:43 PM": "hi" },
      { "11/17/2025, 4:05:43 PM": "hello" },
    ],
  },
  "Room 2": {
    type: "Button",
    stage: "",
    spawnDate: "",
    tempRange: { low: "", high: "" },
    humRange: { low: "", high: "" },
    co2Range: { low: "", high: "" },
    harvest: { substrate: "", totalHarvest: "", dailyHarvest: "" },
    notes: [],
  },
  "Room 3": {
    type: "Chestnut",
    stage: "",
    spawnDate: "",
    tempRange: { low: "", high: "" },
    humRange: { low: "", high: "" },
    co2Range: { low: "", high: "" },
    harvest: { substrate: "", totalHarvest: "", dailyHarvest: "" },
    notes: [],
  },
};

const reportHistory = [];

app.post("/api/getreports", (req, res) => {
  const { email, gatewayImei, date } = req.body || {};
  if (!email || !gatewayImei || !date) {
    return res
      .status(400)
      .json({
        success: false,
        message: "email, gatewayImei, and date are required",
      });
  }

  const sensors = gatewaySensorAssignments[gatewayImei] || [];
  const reports = sensors.map((sensor) => {
    const roomName = sensor.sensor || "";
    const config = roomName ? sensorConfigs[roomName] : null;
    const hasData = Boolean(config && config.savedDate === date);
    const picked = hasData ? config : null;

    return {
      roomName,
      type: picked?.type || "",
      spawnDate: picked?.spawnDate || "",
      stage: picked?.stage || "",
      dailyHarvest: picked?.harvest?.dailyHarvest || "",
      totalHarvest: picked?.harvest?.totalHarvest || "",
      totalSubstrate: picked?.harvest?.substrate || "",
      savedDate: picked?.savedDate || "",
      savedTime: picked?.savedTime || "",
      hasData,
    };
  });

  return res.json({
    success: true,
    gatewayImei,
    date,
    reports,
  });
});

app.post("/api/graphdata", (req, res) => {
  const imei = String(req.body?.imei || "").trim();
  const room = String(req.body?.room || "").trim();

  if (!imei || !room) {
    return res.status(400).json({
      success: false,
      message: "imei and room are required",
    });
  }

  const sensors = gatewaySensorAssignments[imei] || [];
  const sensor = sensors.find(
    (entry) => String(entry?.sensor || "").trim() === room,
  );

  if (!sensor) {
    return res.status(404).json({
      success: false,
      message: "Room not found for this gateway",
    });
  }

  return res.json({
    success: true,
    imei,
    room,
    points: [],
  });
});

app.post("/api/reportdata", (req, res) => {
  const {
    name,
    type,
    stage,
    spawnDate,
    substrate,
    dailyHarvest,
    totalHarvest,
    savedDate,
    savedTime,
    cropAgeDays,
  } = req.body || {};

  if (!name) {
    return res.status(400).json({
      success: false,
      message: "Sensor name is required",
    });
  }

  reportHistory.push({
    name,
    type: type || "",
    stage: stage || "",
    spawnDate: spawnDate || "",
    substrate: substrate || "",
    dailyHarvest: dailyHarvest || "",
    totalHarvest: totalHarvest || "",
    savedDate: savedDate || "",
    savedTime: savedTime || "",
    cropAgeDays: cropAgeDays || "",
    receivedAt: new Date().toISOString(),
  });

  return res.json({
    success: true,
    message: "Report data saved.",
  });
});

// Get configuration for a specific sensor
app.post("/api/getsensorconfig", (req, res) => {
  const { name } = req.body;
  if (!name)
    return res.status(400).json({ message: "Sensor name is required" });
  const sensor = sensorConfigs[name];
  if (!sensor) return res.status(404).json({ message: "Sensor not found" });
  res.json({ success: true, name, ...sensor });
});

// Save sensor configuration (in-memory)
app.post("/api/saveconfig", (req, res) => {
  const { name, ...config } = req.body || {};
  const safeName = String(name || "").trim();
  if (!safeName) {
    return res.status(400).json({
      success: false,
      message: "Sensor name is required",
    });
  }
  sensorConfigs[safeName] = { ...config, name: safeName };
  console.log(`Saved configuration for ${safeName}:`, sensorConfigs[safeName]);
  res.json({
    success: true,
    name: safeName,
    message: `Configuration for ${safeName} saved.`,
  });
});

// Start server
app.listen(8888, () => {
  console.log("Server running on http://localhost:8888");
});
