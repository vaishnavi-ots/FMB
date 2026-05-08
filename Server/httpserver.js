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
    const query = await client
      .db("FMB")
      .collection("Users")
      .updateOne({ email: req.body.email }, { $set: req.body });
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

  var dataarray = [];
  for (let i = 0; i < data.devices.length; i++) {
    if (data.devices[i].type != "display") {
      const sendata = await client
        .db("FMB")
        .collection("data")
        .find({ imei: req.body.imei, address: data.devices[i].address })
        .sort({ _id: -1 })
        .project({ _id: 0, imei: 0, address: 0, timestamp: 0, datetime: 0 })
        .limit(1)
        .toArray();

      if (sendata.length > 0) {
        sendata[0].sensor = data.devices[i].name;

        const configData = await client
          .db("FMB")
          .collection("SensorConfigs")
          .find({ name: data.devices[i].name }, { _id: 0 })
          .project({ _id: 0 })
          .toArray();
        if (configData.length > 0) {
          sendata[0].type = configData[0].type;
        }
        dataarray.push(sendata[0]);
      }
    }
  }
  res.json({
    success: true,
    imei: req.body.imei,
    count: dataarray.length,
    sensors: dataarray,
  });
});

app.post("/api/sensors/rename", async (req, res) => {
  const updateInDb = await client
    .db("FMB")
    .collection("GatewayConfigs")
    .updateOne(
      { imei: req.body.gatewayImei },
      {
        $set: {
          "devices.$[device].name": req.body.newSensorName,
        },
      },
      {
        arrayFilters: [{ "device.name": req.body.oldSensorName }],
      },
    );
  if (updateInDb.matchedCount === 1 && updateInDb.modifiedCount === 1) {
    const updateInDbAgain = await client
      .db("FMB")
      .collection("SensorConfigs")
      .updateOne(
        { name: req.body.oldSensorName },
        {
          $set: {
            name: req.body.newSensorName,
          },
        },
      );
    if (
      updateInDbAgain.matchedCount === 1 &&
      updateInDbAgain.modifiedCount === 1
    ) {
      return res.json({
        success: true,
        message: "Sensor renamed successfully in Gateway and Sensor configs",
      });
    }
  } else if (updateInDb.matchedCount === 1 && updateInDb.modifiedCount === 0) {
    return res.json({
      success: true,
      message: "Sensor name is the same as the old name",
    });
  } else {
    return res
      .status(404)
      .json({ success: false, message: "Gateway or sensor not found" });
  }
});

app.post("/api/saveconfig", async (req, res) => {
  const storeInDb = await client
    .db("FMB")
    .collection("SensorConfigs")
    .updateOne(
      { name: req.body.name },
      { $set: req.body },
      {
        upsert: true,
      },
    );
  if (storeInDb.acknowledged) {
    res.json({
      success: true,
      message: `Configuration for ${req.body.name} saved.`,
    });
  } else {
    return res
      .status(500)
      .json({ success: false, message: "Failed to save configuration" });
  }
});

app.post("/api/getsensorconfig", async (req, res) => {
  const data = await client
    .db("FMB")
    .collection("SensorConfigs")
    .find({ name: req.body.name }, { _id: 0 })
    .project({ _id: 0 })
    .toArray();
  if (data) {
    data[0].success = true;
    res.json(data[0]);
  }
});

app.post("/api/reportdata", async (req, res) => {
  try {
    const storeInDb = await client
      .db("FMB")
      .collection("Reports")
      .insertOne(req.body);
    if (storeInDb.acknowledged) {
      return res.json({
        success: true,
        message: "Report data saved.",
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

app.post("/api/getreports", async (req, res) => {
  const gat = await client
    .db("FMB")
    .collection("Gateways")
    .findOne({ imei: req.body.gatewayImei, email: req.body.email });
  if (!gat) {
    return res
      .status(404)
      .json({ success: false, message: "Gateway not found for this user" });
  }

  const data = await client
    .db("FMB")
    .collection("GatewayConfigs")
    .findOne({ imei: req.body.gatewayImei });
  if (data) {
    var reportDataArray = [];
    for (let i = 0; i < data.devices.length; i++) {
      if (data.devices[i].type != "display") {
        const query = await client
          .db("FMB")
          .collection("Reports")
          .find({ name: data.devices[i].name })
          .project({ _id: 0 })
          .toArray();
        if (query.length > 0) {
          reportDataArray = reportDataArray.concat(query);
        }
      }
    }
    res.json({
      success: true,
      imei: req.body.gatewayImei,
      reports: reportDataArray,
    });
  } else {
    return res
      .status(404)
      .json({ success: false, message: "Gateway not found" });
  }
});

app.post("/api/graphdata", async (req, res) => {
  const data = await client
    .db("FMB")
    .collection("GatewayConfigs")
    .findOne({ imei: req.body.imei });

  const result = data.devices.find((obj) => obj.name === req.body.name);
  const unixTimestamp = Math.floor(new Date(req.body.date).getTime() / 1000);
  const nextDayUnixTimestamp = unixTimestamp + 24 * 60 * 60;
  const query = await client
    .db("FMB")
    .collection("data")
    .find({
      address: result.address,
      imei: req.body.imei,
      timestamp: { $gte: unixTimestamp, $lte: nextDayUnixTimestamp },
    })
    .project({ _id: 0, imei: 0, address: 0, timestamp: 0 })
    .toArray();

  res.json({
    success: true,
    imei: req.body.imei,
    name: req.body.name,
    points: query,
  });
});

app.listen(8888, () => {
  console.log("Server running on http://localhost:8888");
});
