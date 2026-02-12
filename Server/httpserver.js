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

app.post("/api/register", async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;
    if (!name || !email || !phone || !password) {
      return res
        .status(400)
        .json({ success: false, message: "All fields are required" });
    } else {
      const storeInDb = await client.db("FMB").collection("Users").updateOne(
        { email: email },
        { $set: req.body },
        {
          upsert: true,
        },
      );
      console.log("User registration result:", storeInDb);
      if (storeInDb.acknowledged) {
        res.json({ success: true, message: "Registration successful!" });
      }
    }
  } catch (error) {
    console.error("Error during registration:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

// Temporary mock user
const users = [
  { email: "user@example.com", password: "1234" },
  { phone: "9876543210", password: "9999" },
  { username: "mushuser", password: "abcd" },
];

app.post("/api/login", (req, res) => {
  const { loginType, identifier, password } = req.body;

  const user = users.find(
    (u) => u[loginType] === identifier && u.password === password,
  );

  if (user) {
    return res.json({ success: true, message: "Login successful!" });
  } else {
    return res
      .status(401)
      .json({ success: false, message: "Invalid credentials" });
  }
});

app.get("/api/rooms", async (req, res) => {
  const query = await client
    .db("FMB")
    .collection("data")
    .findOne({}, { sort: { _id: -1 } });
  res.json(query.data);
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

// Start server
app.listen(8888, () => {
  console.log("Server running on http://localhost:8888");
});
