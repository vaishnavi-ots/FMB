// app.js
// const express = require("express");
// const app = express();
// const cors = require("cors");
// let MongoClient = require("mongodb").MongoClient;
// const client = new MongoClient("mongodb://148.135.137.244:26045/");

import express from "express";
import cors from "cors";
import { MongoClient } from "mongodb";

const app = express();
const client = new MongoClient("mongodb://148.135.137.244:26045/");

// Middleware to parse JSON body
app.use(cors());
app.use(express.json());
let vegetationMessage = "";
const gateways = [
  { name: "Gateway Alpha", imei: "356789012345678" },
  { name: "Gateway Beta", imei: "356789098765432" },
  { name: "Gateway Gamma", imei: "356789011122233" },
];
const userGatewayAssignments = {
  mushuser: ["356789012345678", "356789011122233"],
  "user@example.com": ["356789098765432"],
  9876543210: ["356789012345678"],
};
const gatewayRoomAssignments = {
  356789012345678: [
    { room: "Room 1", temp: 24, hum: 78, co2: 560, type: "Oyster" },
    { room: "Room 2", temp: 23, hum: 74, co2: 545, type: "Button" },
    { room: "Room 3", temp: 24, hum: 78, co2: 560, type: "Oyster" },
    { room: "Room 4", temp: 23, hum: 74, co2: 545, type: "Button" },
    { room: "Room 5", temp: 23, hum: 74, co2: 545, type: "Button" },
    { room: "Room 6", temp: 23, hum: 74, co2: 545, type: "Button" },
  ],
  356789098765432: [
    { room: "Room 3", temp: 25, hum: 76, co2: 590, type: "Chestnut" },
  ],
  356789011122233: [
    { room: "Room 4", temp: 22, hum: 72, co2: 530, type: "Oyster" },
    { room: "Room 5", temp: 24, hum: 75, co2: 575, type: "Button" },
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

const getVegetationMessage = (user) => {
  if (user?.mushroom && user?.poly)
    return "Registered for Mushroom + Polyhouse dashboards";
  if (user?.mushroom) return "Registered for Mushroom dashboard";
  if (user?.poly) return "Registered for Polyhouse dashboard";
  return "No vegetation selected";
};

app.post("/api/login", (req, res) => {
  const { loginType, identifier, password } = req.body;

  const user = users.find(
    (u) => u[loginType] === identifier && u.password === password,
  );

  if (user) {
    const username = user.username || identifier;
    const vegetationText = getVegetationMessage(user);
    console.log({
      success: true,
      message: "Login successful!",
      vegitation: vegetationText,
      username,
    });
    return res.json({
      success: true,
      message: "Login successful!",
      vegitation: vegetationText,
      username,
    });
  } else {
    return res
      .status(401)
      .json({ success: false, message: "Invalid credentials" });
  }
});

app.post("/api/register", (req, res) => {
  const { username, email, phone, password, mushroom, poly } = req.body;

  if (!username || !email || !phone || !password) {
    return res
      .status(400)
      .json({ success: false, message: "All fields are required" });
  }

  // Hard-coded responses based on selection

  if (mushroom && poly) {
    vegetationMessage = "Registered for Mushroom + Polyhouse dashboards";
  } else if (mushroom) {
    vegetationMessage = "Registered for Mushroom dashboard";
  } else if (poly) {
    vegetationMessage = "Registered for Polyhouse dashboard";
  }

  // check if already exists
  const existingUser = users.find(
    (u) => u.username === username || u.email === email || u.phone === phone,
  );

  if (existingUser) {
    return res
      .status(409)
      .json({ success: false, message: "User already exists" });
  }

  // store in memory
  users.push({
    username,
    email,
    phone,
    password,
    mushroom: Boolean(mushroom),
    poly: Boolean(poly),
  });
  console.log("Registered Users:", users);

  return res.json({
    success: true,
    message: "Registration successful!",
    vegitation: vegetationMessage,
  });
});

app.post("/api/user/profile", (req, res) => {
  const { username } = req.body;

  if (!username) {
    return res
      .status(400)
      .json({ success: false, message: "username is required" });
  }

  const user = users.find((u) => u.username === username);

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
      mushroom: Boolean(user.mushroom),
      poly: Boolean(user.poly),
    },
  });
});

app.post("/api/user/update", (req, res) => {
  const { username, email, phone, password, mushroom, poly } = req.body;

  if (!username) {
    return res
      .status(400)
      .json({ success: false, message: "username is required" });
  }

  const userIndex = users.findIndex((u) => u.username === username);

  if (userIndex === -1) {
    return res.status(404).json({ success: false, message: "User not found" });
  }

  if (!email || !phone || !password) {
    return res
      .status(400)
      .json({ success: false, message: "All fields are required" });
  }
  if (!mushroom && !poly) {
    return res.status(400).json({
      success: false,
      message: "Please select at least one vegetation option",
    });
  }

  if (!/^\d{10}$/.test(phone)) {
    return res
      .status(400)
      .json({ success: false, message: "Phone must be 10 digits" });
  }

  const duplicate = users.find(
    (u, idx) => idx !== userIndex && (u.email === email || u.phone === phone),
  );
  if (duplicate) {
    return res
      .status(409)
      .json({ success: false, message: "Email or phone already exists" });
  }

  users[userIndex] = {
    ...users[userIndex],
    username,
    email,
    phone,
    password,
    mushroom: Boolean(mushroom),
    poly: Boolean(poly),
  };

  return res.json({
    success: true,
    message: "Profile updated successfully",
    vegitation: getVegetationMessage(users[userIndex]),
  });
});

app.get("/api/rooms", async (req, res) => {
  const query = await client
    .db("FMB")
    .collection("data")
    .findOne({}, { sort: { _id: -1 } });
  res.json(query.data);
});

app.post("/api/gateways/by-user", (req, res) => {
  const { username } = req.body;

  if (!username) {
    return res.status(400).json({ message: "username is required" });
  }

  const assignedImeis = userGatewayAssignments[username] || [];
  const assignedGateways = gateways.filter((gateway) =>
    assignedImeis.includes(gateway.imei),
  );

  return res.json({
    username,
    count: assignedGateways.length,
    gateways: assignedGateways,
  });
});

app.post("/api/gateways/add", (req, res) => {
  const { username, name, imei } = req.body;

  if (!username || !name || !imei) {
    return res.status(400).json({
      success: false,
      message: "username, name and imei are required",
    });
  }

  if (!/^\d+$/.test(imei)) {
    return res.status(400).json({
      success: false,
      message: "imei must contain only numbers",
    });
  }

  const trimmedName = String(name).trim();
  const trimmedImei = String(imei).trim();
  const existingGateway = gateways.find(
    (gateway) => gateway.imei === trimmedImei,
  );

  if (!existingGateway) {
    gateways.push({ name: trimmedName, imei: trimmedImei });
  }

  const assignedImeis = userGatewayAssignments[username] || [];
  if (!assignedImeis.includes(trimmedImei)) {
    userGatewayAssignments[username] = [...assignedImeis, trimmedImei];
  }

  const assignedGateways = gateways.filter((gateway) =>
    (userGatewayAssignments[username] || []).includes(gateway.imei),
  );

  return res.json({
    success: true,
    message: "Gateway added successfully",
    username,
    gateway: { name: trimmedName, imei: trimmedImei },
    gateways: assignedGateways,
  });
});

app.post("/api/rooms/by-gateway", (req, res) => {
  const { imei } = req.body;

  if (!imei) {
    return res.status(400).json({ message: "imei is required" });
  }

  const rooms = gatewayRoomAssignments[imei] || [];
  return res.json({
    imei,
    count: rooms.length,
    rooms,
  });
});

const roomConfigs = {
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

// Get configuration for a specific room
app.get("/api/room/:name", (req, res) => {
  const { name } = req.params;
  const room = roomConfigs[name];
  if (!room) return res.status(404).json({ message: "Room not found" });
  res.json(room);
});

// Save room configuration (in-memory)
app.post("/api/room/:name", (req, res) => {
  const { name } = req.params;
  const config = req.body;
  roomConfigs[name] = config;
  console.log(`Saved configuration for ${name}:`, config);
  res.json({ success: true, message: `Configuration for ${name} saved.` });
});

app.post("/api/gateways/add", (req, res) => {
  const { userName, name, imei } = req.body;

  if (!userName || !name || !imei) {
    return res.status(400).json({
      success: false,
      message: "userName, name and imei are required",
    });
  }

  if (!/^\d+$/.test(imei)) {
    return res.status(400).json({
      success: false,
      message: "imei must contain only numbers",
    });
  }

  const trimmedName = String(name).trim();
  const trimmedImei = String(imei).trim();
  const existingGateway = gateways.find(
    (gateway) => gateway.imei === trimmedImei,
  );

  if (!existingGateway) {
    gateways.push({ name: trimmedName, imei: trimmedImei });
  }

  const assignedImeis = userGatewayAssignments[userName] || [];
  if (!assignedImeis.includes(trimmedImei)) {
    userGatewayAssignments[userName] = [...assignedImeis, trimmedImei];
  }

  const assignedGateways = gateways.filter((gateway) =>
    (userGatewayAssignments[userName] || []).includes(gateway.imei),
  );

  return res.json({
    success: true,
    message: "Gateway added successfully",
    userName,
    gateway: { name: trimmedName, imei: trimmedImei },
    gateways: assignedGateways,
  });
});

// Start server
app.listen(8888, () => {
  console.log("Server running on http://localhost:8888");
});
