import {
  parseAvlData as _parseAvlData,
  bigtolittlejson as _bigtolittlejson,
  parseModbusresponse as _parseModbusresponse,
} from "./lib/fmb225parser.js";
import { createServer } from "net";
import { MongoClient } from "mongodb";
import { time } from "console";

// const client = new MongoClient("mongodb://127.0.0.1:26045/");
const client = new MongoClient("mongodb://testserv.ortusolis.in:26045/");
const port = 4325;
const host = "127.0.0.1";
// const host = "148.135.137.244";
// const host = "82.29.166.34";
const server = createServer();
server.listen(port, host, () => {
  console.log("TCP Server is running on port " + port + ".");
});

let sockets = [];
const readhex = await client
  .db("FMB")
  .collection("config")
  .findOne({ type: "validIMEI" });
const validHexStrings = readhex.data;

server.on("connection", function (sock) {
  sockets.push(sock);

  sock.on("data", async function (data) {
    try {
      console.log(
        "Start here-----------------------------------------------------------------",
      );
      var newData = Buffer.from(data);
      const hexString = newData.toString("hex");
      if (validHexStrings.includes(hexString)) {
        var conid = hexString.replace("000f", "");
        var sockid = "";
        for (let i = 1; i < conid.length; i += 2) {
          sockid += conid[i];
        }
        sock.id = sockid;
        console.log(sock.id + " Connected");
        const now = new Date();
        const currentTime = now.toLocaleTimeString();
        const dateString =
          now.getDate() + "/" + (now.getMonth() + 1) + "/" + now.getFullYear();
        console.log("IMEI in at " + currentTime + " on " + dateString);
        const hexResponseString = "01";
        const responseBuffer = Buffer.from(hexResponseString, "hex");
        console.log("Out: ");
        console.log(responseBuffer);
        sock.write(responseBuffer);
      } else {
        const readconf = await client
          .db("FMB")
          .collection("GatewayConfigs")
          .findOne({ imei: sock.id });
        if (hexString.length > 70) {
          const now = new Date();
          const currentTime = now.toLocaleTimeString();
          const dateString =
            now.getDate() +
            "/" +
            (now.getMonth() + 1) +
            "/" +
            now.getFullYear();
          console.log(
            "FMB hex in at " +
              currentTime +
              " on " +
              dateString +
              " from " +
              sock.id,
          );
          const parsedResult = _parseAvlData(hexString);
          // const littleResult = _bigtolittlejson(parsedResult);
          // let json = {
          //   timestamp: new Date(),
          //   imei: sock.id,
          //   data: littleResult,
          // };
          // const query = await client
          //   .db("FMB")
          //   .collection("data")
          //   .insertOne(json);
          var cnt = parsedResult.meta.avlCount;
          var cntstr = cnt.toString(16);
          const paddedHexString = cntstr.padStart(8, "0");
          const responseBuffer1 = Buffer.from(paddedHexString, "hex");
          console.log("Out: ");
          console.log(responseBuffer1);
          sock.write(responseBuffer1);

          //trial for logic
          for (let i = 0; i < readconf.devices.length; i++) {
            if (readconf.devices[i].type !== "display") {
              var addstr = readconf.devices[i].address;
              if (readconf.devices[i].address < 10) {
                addstr = "0" + readconf.devices[i].address;
              }
              const hexResponseStrings =
                "00000000000000100C010E00000008" +
                addstr +
                "030000000305F80100001181";
              const responseBuffers = Buffer.from(hexResponseStrings, "hex");
              sock.write(responseBuffers);
              console.log("RS485 REQ SENT TO " + addstr);
              console.log(responseBuffers);
              const response = await processClientRequest(data);
            }
          }
          //trial for logic

          // const hexResponseStrings =
          //   "00000000000000100C010E0000000802030000000305F80100001181"; //for slave ID 2
          // const responseBuffers = Buffer.from(hexResponseStrings, "hex");
          // sock.write(responseBuffers);
          // console.log("RS485 REQ SENT TO 2 ");
          // console.log(responseBuffers);

          // const response = await processClientRequest(data);

          // const hexResponseStringss =
          //   "00000000000000100C010E0000000803030000000304290100001181"; //for slave ID 3
          // const responseBufferss = Buffer.from(hexResponseStringss, "hex");
          // sock.write(responseBufferss);
          // console.log("RS485 REQ SENT TO 3 ");
          // console.log(responseBufferss);
        } else if (hexString.length < 70) {
          const now = new Date();
          const currentTime = now.toLocaleTimeString();
          console.log("RS485 hex in at " + currentTime + " from " + sock.id);
          const parsedModbus = _parseModbusresponse(hexString);
          if (parsedModbus.modbus.address === 2) {
            console.log("RS485 response from sensor-2 received.");

            const fullfmbcom = await msggen(
              parsedModbus.env.temperature_c,
              parsedModbus.env.humidity_percent,
              parsedModbus.env.co2_ppm,
              parsedModbus.modbus.address,
            );

            const unixTimestampInSeconds = Math.floor(Date.now() / 1000);
            const dateObject = new Date(unixTimestampInSeconds * 1000);
            const istTime = dateObject.toLocaleString("en-IN", {
              timeZone: "Asia/Kolkata",
            });

            var datjson = {
              imei: sock.id,
              address: parsedModbus.modbus.address,
              humidity: parsedModbus.env.temperature_c,
              temperature: parsedModbus.env.humidity_percent,
              timestamp: unixTimestampInSeconds,
              datetime: istTime,
            };

            const query = await client
              .db("FMB")
              .collection("data")
              .insertOne(datjson);

            const tempresponseBuffer = Buffer.from(fullfmbcom, "hex");
            sock.write(tempresponseBuffer);

            console.log("Following sensor information sent to display");
            console.log("Modbus command : " + fullfmbcom);
          } else if (parsedModbus.modbus.address === 3) {
            console.log("RS485 response from sensor-3 received.");

            const fullfmbcom = await msggen(
              parsedModbus.env.temperature_c,
              parsedModbus.env.humidity_percent,
              parsedModbus.env.co2_ppm,
              parsedModbus.modbus.address,
            );
            const unixTimestampInSeconds = Math.floor(Date.now() / 1000);
            const dateObject = new Date(unixTimestampInSeconds * 1000);
            const istTime = dateObject.toLocaleString("en-IN", {
              timeZone: "Asia/Kolkata",
            });
            var datjson = {
              imei: sock.id,
              address: parsedModbus.modbus.address,
              humidity: parsedModbus.env.temperature_c,
              temperature: parsedModbus.env.humidity_percent,
              co2: parsedModbus.env.co2_ppm,
              timestamp: unixTimestampInSeconds,
              datetime: istTime,
            };

            const query = await client
              .db("FMB")
              .collection("data")
              .insertOne(datjson);

            const tempresponseBuffer = Buffer.from(fullfmbcom, "hex");
            sock.write(tempresponseBuffer);

            console.log("Following sensor information sent to display");
            console.log("Modbus command : " + fullfmbcom);
          } else if (parsedModbus.modbus.address === 1) {
            console.log("RS485 response from display received.");
          } else {
            console.log("RS485 response from unknown device.");
            console.log(hexString);
          }
        } else {
          console.log("Unknown data format received. Not FMB or RS485.");
        }
      }
    } catch (error) {
      console.error("An error occurred while processing data:", error);
    }
  });

  sock.on("close", function (data) {
    let index = sockets.findIndex(function (o) {
      return (
        o.remoteAddress === sock.remoteAddress &&
        o.remotePort === sock.remotePort
      );
    });
    if (index !== -1) sockets.splice(index, 1);
    console.log("CLOSED: " + sock.remoteAddress + " " + sock.remotePort);
  });

  sock.on("end", () => {
    // Filter out the disconnected socket
    sockets = sockets.filter((clientSocket) => clientSocket.id !== sock.id);
    console.log(`Client ${sock.id} disconnected`);
  });

  sock.on("error", (err) => {
    console.error(`Socket error for client ${sock.id}:`, err.message);
    // Error handling should also ensure socket is removed if necessary
    sockets = sockets.filter((clientSocket) => clientSocket.id !== sock.id);
  });
});

function crc16Modbus(hex) {
  if (hex.length % 2 !== 0) {
    throw new Error("Invalid hex string length");
  }

  let crc = 0xffff;

  for (let i = 0; i < hex.length; i += 2) {
    const byte = parseInt(hex.substr(i, 2), 16);
    crc ^= byte;

    for (let j = 0; j < 8; j++) {
      if (crc & 0x0001) {
        crc = (crc >> 1) ^ 0xa001;
      } else {
        crc >>= 1;
      }
    }
  }

  // Modbus RTU requires low byte first
  const crcLow = (crc & 0xff).toString(16).padStart(2, "0");
  const crcHigh = ((crc >> 8) & 0xff).toString(16).padStart(2, "0");

  return hex + crcLow + crcHigh;
}

function crc16Fmb(buffer) {
  let crc = 0x0000;
  const poly = 0xa001; // reversed 0x8005

  for (let b of buffer) {
    crc ^= b;

    for (let i = 0; i < 8; i++) {
      if (crc & 0x0001) {
        crc = (crc >> 1) ^ poly;
      } else {
        crc >>= 1;
      }
    }
  }

  return crc & 0xffff;
}

async function processClientRequest(requestData) {
  return new Promise((resolve) => {
    setTimeout(() => {
      // Simulate network delay
      resolve(`Server processed delay`);
    }, 5000);
  });
}

async function msggen(temp, hum, co2, address) {
  temp = Math.round(temp);
  hum = Math.round(hum);
  co2 = Math.round(co2);

  let temphex = hum.toString(16).padStart(4, "0");
  let humhex = temp.toString(16).padStart(4, "0");
  let co2hex = co2.toString(16).padStart(4, "0");
  let startadd = "";
  if (address === 2) {
    startadd = "20 06";
  } else if (address === 3) {
    startadd = "20 09";
  }
  let fullmodbus =
    "01 10 " + startadd + " 00 03 06 " + temphex + humhex + co2hex;
  fullmodbus = fullmodbus.replace(/\s/g, "");
  const fullmodcrc = crc16Modbus(fullmodbus);

  let halffmb = "0C010E0000000F" + fullmodcrc + "01";
  const buffer = Buffer.from(
    halffmb.match(/.{2}/g).map((x) => parseInt(x, 16)),
  );
  const fmbcrcgen = crc16Fmb(buffer);
  let fmbcrc = fmbcrcgen.toString(16).padStart(8, "0").toUpperCase();
  let fullfmbcom = "0000000000000017" + halffmb + fmbcrc;
  return fullfmbcom;
}
