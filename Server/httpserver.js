import express from "express";
import cors from "cors";
import { MongoClient } from "mongodb";
import { otpHandler as otpHandler } from "./lib/messageCentral.js";

const app = express();
const client = new MongoClient("mongodb://148.135.137.244:26045/");

app.use(cors());
app.use(express.json());

app.post("/api/register", async (req, res) => {
  try {
    const { username, email, phone, password } = req.body;
    if (!username || !email || !phone || !password) {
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
      if (storeInDb.acknowledged) {
        res.json({
          success: true,
          message: "Registration successful!",
          mushroom: req.body.mushroom,
          poly: req.body.poly,
        });
      }
    }
  } catch (error) {
    console.error("Error during registration:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

app.post("/api/issueOtp", async (req, res) => {
  try {
    let otpSent = await otpHandler("issueOtp", {
      phoneNumber: req.body.phoneNumber,
    });
    if (otpSent.responseCode === "200") {
      const tempdb = await client
        .db("FMB")
        .collection("Users")
        .findOneAndUpdate(
          { phone: req.body.phoneNumber },
          { $set: { temporaryOTP: otpSent.verificationId } },
        );
      return res.status(200).json({
        statusCode: 200,
        responseData: {
          message: "OTP sent successfully",
          phoneNumber: req.body.phoneNumber,
        },
      });
    } else {
      return res.status(config.successMessageCode).json({
        statusCode: config.forbiddenErrorCode,
        message: "OTP sending failed",
      });
    }
  } catch (error) {
    console.error("Error during login:", error.response.data);
  }
});

app.post("/api/login", async (req, res) => {
  try {
    if (req.body.loginType === "email") {
      const data = await client
        .db("FMB")
        .collection("Users")
        .findOne({ email: req.body.identifier, password: req.body.password });
      if (data) {
        res.json({
          success: true,
          message: "Email login successful!",
          user: data,
        });
      } else {
        res
          .status(401)
          .json({ success: false, message: "Invalid email or password" });
      }
    } else if (req.body.loginType === "username") {
      const data = await client.db("FMB").collection("Users").findOne({
        username: req.body.identifier,
        password: req.body.password,
      });
      console.log(data);
      if (data) {
        res.json({
          success: true,
          message: "Username login successful!",
          user: data,
        });
      } else {
        res
          .status(401)
          .json({ success: false, message: "Invalid username or password" });
      }
    } else if (req.body.loginType === "phone") {
      const data = await client
        .db("FMB")
        .collection("Users")
        .findOne({ phone: req.body.identifier });

      let verifyOtp = await otpHandler("verifyOtp", {
        phoneNumber: req.body.identifier,
        Otp: req.body.temporaryOTP,
        verificationId: data.temporaryOTP,
      });
      if (verifyOtp.responseCode === "200" && data.temporaryOTP != undefined) {
        res.json({
          success: true,
          message: "Phone login successful!",
          user: data,
        });
      } else {
        res.status(401).json({ success: false, message: "Invalid OTP" });
      }
    } else {
      res.status(400).json({ message: "Invalid login type" });
    }
  } catch (error) {
    console.error("Error during login:", error);
  }
});

app.post("/api/user/profile", async (req, res) => {
  try {
    if (!req.body) {
      return res
        .status(400)
        .json({ success: false, message: "Request body is required" });
    }
    const query = await client
      .db("FMB")
      .collection("Users")
      .findOne({ email: req.body.email });
    if (!query) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }
    return res.json({
      success: true,
      user: query,
    });
  } catch (error) {
    console.error("Error fetching user profile:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

app.post("/api/user/update", async (req, res) => {
  try {
    console.log(req.body);
    const query = await client
      .db("FMB")
      .collection("Users")
      .updateOne({ email: req.body.email }, { $set: req.body });
    console.log(query);
    if (query.matchedCount === 1) {
      return res.json({
        success: true,
        message: "Profile updated successfully",
        mushroom: req.body.mushroom,
        poly: req.body.poly,
      });
    } else {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }
  } catch (error) {
    console.error("Error updating user profile:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

app.post("/api/gateways/by-user", async (req, res) => {
  try {
    const query = await client
      .db("FMB")
      .collection("Gateways")
      .find({ email: req.body.email })
      .project({ _id: 0, name: 1, imei: 1 })
      .toArray();
    if (query.length > 0) {
      return res.json({
        email: req.body.email,
        count: query.length,
        gateways: query,
      });
    } else {
      return res.json({
        email: req.body.email,
        count: 0,
        gateways: [],
      });
    }
  } catch (error) {
    console.error("Error fetching gateways for user:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

app.post("/api/gateways/add", async (req, res) => {
  try {
    const storeInDb = await client
      .db("FMB")
      .collection("Gateways")
      .insertOne(req.body);
    if (storeInDb.acknowledged) {
      const query = await client
        .db("FMB")
        .collection("Gateways")
        .find({ email: req.body.email })
        .project({ _id: 0, name: 1, imei: 1 })
        .toArray();

      return res.json({
        success: true,
        message: "Gateway added successfully",
        email: req.body.email,
        gateways: query,
      });
    } else {
      return res
        .status(500)
        .json({ success: false, message: "Failed to add gateway" });
    }
  } catch (error) {
    console.error("Error adding gateway for user:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

app.post("/api/gatewayConfig/update", async (req, res) => {
  try {
    const storeInDb = await client
      .db("FMB")
      .collection("GatewayConfigs")
      .updateOne(
        { imei: req.body.imei },
        { $set: req.body },
        {
          upsert: true,
        },
      );
    if (storeInDb.acknowledged) {
      res.json({
        success: true,
        message: "Config added successfully",
      });
    } else {
      return res
        .status(500)
        .json({ success: false, message: "Failed to add gateway config" });
    }
  } catch (error) {
    console.error("Error adding gateway config:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

app.post("/api/sensors/by-gateway", async (req, res) => {
  const data = await client
    .db("FMB")
    .collection("GatewayConfigs")
    .findOne({ imei: req.body.imei });

  const structuredArray = Object.entries(data.rs485add).map(([key, value]) => {
    return { name: key, value: value };
  });

  for (let i = 0; i < structuredArray.length; i++) {
    var sensorType = structuredArray[i].name;
    if (structuredArray[i].name != "Displays") {
      for (let j = 0; j < structuredArray[i].value.length; j++) {
        var sensorAddress = structuredArray[i].value[j];
        console.log(
          "Sensor Type:",
          sensorType,
          "Sensor Address:",
          sensorAddress,
        );
        const data = await client
          .db("FMB")
          .collection("data")
          .find({ imei: req.body.imei, address: sensorAddress })
          .sort({ _id: -1 })
          .limit(1)
          .toArray();
        if (data.length > 0) {
          console.log(data);
        }
      }
    }
  }
});

app.listen(8888, () => {
  console.log("Server running on http://localhost:8888");
});
