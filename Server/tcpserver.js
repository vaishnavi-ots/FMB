import {
  parseAvlData as _parseAvlData,
  bigtolittlejson as _bigtolittlejson,
  parseModbusresponse as _parseModbusresponse,
} from "./fmb225parser.js";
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
  // console.log("CONNECTED: " + sock.remoteAddress + ":" + sock.remotePort);
  sockets.push(sock);

  sock.on("data", async function (data) {
    try {
      console.log("Start here");
      var newData = Buffer.from(data);
      const hexString = newData.toString("hex");
      // if (validHexStrings.includes(hexString)) {
      //   const now = new Date();
      //   const currentTime = now.toLocaleTimeString();
      //   console.log("IMEI in at " + currentTime);
      //   const hexResponseString = "01";
      //   const responseBuffer = Buffer.from(hexResponseString, "hex");
      //   console.log("Out: ");
      //   console.log(responseBuffer);
      //   sock.write(responseBuffer);
      // } else {
      //   const now = new Date();
      //   const currentTime = now.toLocaleTimeString();
      //   console.log("Hex in at " + currentTime);

      //   const parsedResult = _parseAvlData(hexString);
      //   const littleResult = _bigtolittlejson(parsedResult);
      //   var json;
      //   if (littleResult === null) {
      //     console.log("not big json");
      //     const parsedModbus = _parseModbusresponse(hexString);
      //     console.log(parsedModbus);
      //   } else {
      //     json = {
      //       timestamp: new Date(),
      //       data: littleResult,
      //     };
      //     // console.log(JSON.stringify(parsedResult));
      //     const query = await client
      //       .db("FMB")
      //       .collection("data")
      //       .insertOne(json);
      //     console.log(query);
      //     var cnt = parsedResult.meta.avlCount;
      //     var cntstr = cnt.toString(16);
      //     const paddedHexString = cntstr.padStart(8, "0");
      //     // const hexResponseString1 = "0000000E";
      //     const responseBuffer1 = Buffer.from(paddedHexString, "hex");
      //     console.log("Out: ");
      //     console.log(responseBuffer1);
      //     sock.write(responseBuffer1);

      //     const hexResponseStrings =
      //       // "00000000000000100C010E0000000801030000000305CB 0100001181";              //for slave ID 1
      //       // "00000000000000100C010E0000000802030000000305F8 0100001181";          //for slave ID 2
      //       // "00000000000000100C010E0000000803030000000304290100001181";              //for slave ID 3
      //       "00000000000000100C010E00000008010620080019C2020100001181"; //for slave ID 1 display
      //     const responseBuffers = Buffer.from(hexResponseStrings, "hex");
      //     sock.write(responseBuffers);
      //     console.log("RS485 REQ SENT ");
      //     console.log(responseBuffers);
      //   }
      // }
      if (validHexStrings.includes(hexString)) {
        console.log("Valid IMEI received.");
      } else {
        if (hexString.length > 70) {
          console.log("FMB data received.");
          const parsedResult = _parseAvlData(hexString);
          const littleResult = _bigtolittlejson(parsedResult);
          console.log(littleResult);
        } else if (hexString.length < 70) {
          console.log("RS485 data received.");
          const parsedModbus = _parseModbusresponse(hexString);
          console.log(parsedModbus.modbus.address);
          if (
            parsedModbus.modbus.address === 2 ||
            parsedModbus.modbus.address === 3
          ) {
            console.log("RS485 response from sensors received.");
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
      // Code to handle the error
      console.error("An error occurred while processing data:", error);
    }

    // sockets.forEach(function (sock, index, array) {
    // sock.write(
    //   sock.remoteAddress +
    //     ":" +
    //     sock.remotePort +
    //     " said " +
    //     "Thank you" +
    //     "\n"
    // );
    // });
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
