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
    console.log(req.body);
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
      const data = await client
        .db("FMB")
        .collection("Users")
        .findOne({ name: req.body.identifier, password: req.body.password });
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

// app.get("/api/rooms", async (req, res) => {
//   const query = await client
//     .db("FMB")
//     .collection("data")
//     .findOne({}, { sort: { _id: -1 } });
//   res.json(query.data);
// });

app.post("/api/user/profile", (req, res) => {
  console.log(req.body);
  // const { identifier } = req.body;

  // if (!identifier) {
  //   return res
  //     .status(400)
  //     .json({ success: false, message: "identifier is required" });
  // }

  // const user = users.find(
  //   (u) =>
  //     u.username === identifier ||
  //     u.email === identifier ||
  //     u.phone === identifier,
  // );

  // if (!user) {
  //   return res.status(404).json({ success: false, message: "User not found" });
  // }

  // return res.json({
  //   success: true,
  //   user: {
  //     name: user.name || "",
  //     email: user.email || "",
  //     phone: user.phone || "",
  //     password: user.password || "",
  //     username: user.username || "",
  //     mushroom: Boolean(user.mushroom),
  //     poly: Boolean(user.poly),
  //   },
  // });
});

app.listen(8888, () => {
  console.log("Server running on http://localhost:8888");
});
