import {
  parseAvlData as _parseAvlData,
  bigtolittlejson as _bigtolittlejson,
  parseModbusresponse as _parseModbusresponse,
} from "../lib/fmb225parser.js";
import { createServer } from "net";
import { MongoClient } from "mongodb";

const client = new MongoClient("mongodb://127.0.0.1:26045/");
const port = 4325;
const host = "127.0.0.1";
// const host = "148.135.137.244";
const server = createServer();
server.listen(port, host, () => {
  console.log("TCP Server is running on port " + port + ".");
});

let sockets = [];
const validHexStrings = [
  "000f333533363931383434363636383039",
  "000f333533363931383434363736343835",
  "000f333533363931383434363830383931",
  "000f333533373432333735313931313435",
];

server.on("connection", function (sock) {
  sockets.push(sock);

  sock.on("data", async function (data) {
    try {
      console.log("Start here");
      var newData = Buffer.from(data);
      const hexString = newData.toString("hex");
      if (validHexStrings.includes(hexString)) {
        const now = new Date();
        const currentTime = now.toLocaleTimeString();
        console.log("IMEI in at " + currentTime);
        const hexResponseString = "01";
        const responseBuffer = Buffer.from(hexResponseString, "hex");
        console.log("Out: ");
        console.log(responseBuffer);
        sock.write(responseBuffer);
      } else {
        if (hexString.length > 70) {
          const now = new Date();
          const currentTime = now.toLocaleTimeString();
          console.log("FMB hex in at " + currentTime);
          const parsedResult = _parseAvlData(hexString);
          const littleResult = _bigtolittlejson(parsedResult);
          let json = {
            timestamp: new Date(),
            data: littleResult,
          };
          const query = await client
            .db("FMB")
            .collection("data")
            .insertOne(json);
          var cnt = parsedResult.meta.avlCount;
          var cntstr = cnt.toString(16);
          const paddedHexString = cntstr.padStart(8, "0");
          const responseBuffer1 = Buffer.from(paddedHexString, "hex");
          console.log("Out: ");
          console.log(responseBuffer1);
          sock.write(responseBuffer1);
          const hexResponseStrings =
            "00000000000000100C010E0000000802030000000305F80100001181"; //for slave ID 2
          const responseBuffers = Buffer.from(hexResponseStrings, "hex");
          sock.write(responseBuffers);
          console.log("RS485 REQ SENT TO 2 ");
          console.log(responseBuffers);

          const response = await processClientRequest(data);

          // const hexResponseStringss =
          //   "00000000000000100C010E0000000803030000000304290100001181"; //for slave ID 3
          // const responseBufferss = Buffer.from(hexResponseStringss, "hex");
          // sock.write(responseBufferss);
          // console.log("RS485 REQ SENT TO 3 ");
          // console.log(responseBufferss);
        } else if (hexString.length < 70) {
          const now = new Date();
          const currentTime = now.toLocaleTimeString();
          console.log("RS485 hex in at " + currentTime);
          const parsedModbus = _parseModbusresponse(hexString);
          if (parsedModbus.modbus.address === 2) {
            console.log("RS485 response from sensor-2 received.");
            let temp = parsedModbus.env.temperature_c;
            let hum = parsedModbus.env.humidity_percent;
            let co2 = parsedModbus.env.co2_ppm;
            temp = Math.round(temp);
            hum = Math.round(hum);
            co2 = Math.round(co2);

            let temphex = temp.toString(16).padStart(4, "0");
            let humhex = hum.toString(16).padStart(4, "0");
            let co2hex = co2.toString(16).padStart(4, "0");

            let tempmodbus = "01 06 20 06 " + temphex;
            let hummodbus = "01 06 20 07 " + humhex;
            let co2modbus = "01 06 20 08 " + co2hex;

            const tempfmb = crc16Modbus(tempmodbus);
            const humfmb = crc16Modbus(hummodbus);
            const co2fmb = crc16Modbus(co2modbus);

            const tempoutput = tempmodbus + " " + tempfmb.modbusFormat;
            let tempnoSpaces = tempoutput.replace(/\s/g, "");
            let fulltempcom =
              "00000000000000130c01060000000b" +
              tempnoSpaces +
              "15663d010000451e";
            const tempresponseBuffer = Buffer.from(fulltempcom, "hex");
            sock.write(tempresponseBuffer);
            const response = await processClientRequest(data);
            const humoutput = hummodbus + " " + humfmb.modbusFormat;
            let humnoSpaces = humoutput.replace(/\s/g, "");
            let fullhumcom =
              "00000000000000130c01060000000b" +
              humnoSpaces +
              "15663d010000451e";
            const humresponseBuffer = Buffer.from(fullhumcom, "hex");
            sock.write(humresponseBuffer);
            const responsee = await processClientRequest(data);
            const cotwooutput = co2modbus + " " + co2fmb.modbusFormat;
            let cotwonoSpaces = cotwooutput.replace(/\s/g, "");
            let fullcotwocom =
              "00000000000000130c01060000000b" +
              cotwonoSpaces +
              "15663d010000451e";
            const cotworesponseBuffer = Buffer.from(fullcotwocom, "hex");
            sock.write(cotworesponseBuffer);

            console.log("Following sensor information sent to display");
            console.log("Temperature : " + fulltempcom);
            console.log("Humidity    : " + fullhumcom);
            console.log("Co2         : " + fullcotwocom);
          } else if (parsedModbus.modbus.address === 3) {
            console.log("RS485 response from sensors received.");
            let temp = parsedModbus.env.temperature_c;
            let hum = parsedModbus.env.humidity_percent;
            let co2 = parsedModbus.env.co2_ppm;
            temp = Math.round(temp);
            hum = Math.round(hum);
            co2 = Math.round(co2);

            let temphex = temp.toString(16).padStart(4, "0");
            let humhex = hum.toString(16).padStart(4, "0");
            let co2hex = co2.toString(16).padStart(4, "0");

            let tempmodbus = "01 06 20 09 " + temphex;
            let hummodbus = "01 06 20 10 " + humhex;
            let co2modbus = "01 06 20 11 " + co2hex;

            const tempfmb = crc16Modbus(tempmodbus);
            const humfmb = crc16Modbus(hummodbus);
            const co2fmb = crc16Modbus(co2modbus);

            const tempoutput = tempmodbus + " " + tempfmb.modbusFormat;
            let tempnoSpaces = tempoutput.replace(/\s/g, "");
            let fulltempcom =
              "00000000000000130c01060000000b" +
              tempnoSpaces +
              "15663d010000451e";
            const tempresponseBuffer = Buffer.from(fulltempcom, "hex");
            sock.write(tempresponseBuffer);
            const response = await processClientRequest(data);
            const humoutput = hummodbus + " " + humfmb.modbusFormat;
            let humnoSpaces = humoutput.replace(/\s/g, "");
            let fullhumcom =
              "00000000000000130c01060000000b" +
              humnoSpaces +
              "15663d010000451e";
            const humresponseBuffer = Buffer.from(fullhumcom, "hex");
            sock.write(humresponseBuffer);
            const responsee = await processClientRequest(data);
            const cotwooutput = co2modbus + " " + co2fmb.modbusFormat;
            let cotwonoSpaces = cotwooutput.replace(/\s/g, "");
            let fullcotwocom =
              "00000000000000130c01060000000b" +
              cotwonoSpaces +
              "15663d010000451e";
            const cotworesponseBuffer = Buffer.from(fullcotwocom, "hex");
            sock.write(cotworesponseBuffer);

            console.log("Following sensor information sent to display");
            console.log("Temperature : " + fulltempcom);
            console.log("Humidity    : " + fullhumcom);
            console.log("Co2         : " + fullcotwocom);
          } else if (parsedModbus.modbus.address === 1) {
            console.log("RS485 response from display received.");
          } else {
            console.log("RS485 response from unknown device.");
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
});

function crc16Modbus(hexString) {
  // Remove spaces and split into bytes
  const bytes = hexString
    .trim()
    .split(/\s+/)
    .map((b) => parseInt(b, 16));

  let crc = 0xffff;

  for (let byte of bytes) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) {
      if (crc & 0x0001) {
        crc = (crc >> 1) ^ 0xa001;
      } else {
        crc >>= 1;
      }
    }
  }

  // Return low byte first, high byte second (Modbus format)
  const lowByte = crc & 0xff;
  const highByte = (crc >> 8) & 0xff;

  return {
    crc: crc.toString(16).toUpperCase().padStart(4, "0"),
    modbusFormat: `${lowByte
      .toString(16)
      .toUpperCase()
      .padStart(2, "0")} ${highByte
      .toString(16)
      .toUpperCase()
      .padStart(2, "0")}`,
  };
}

async function processClientRequest(requestData) {
  return new Promise((resolve) => {
    setTimeout(() => {
      // Simulate network delay
      resolve(`Server processed: ${requestData.toUpperCase()}`);
    }, 500);
  });
}
