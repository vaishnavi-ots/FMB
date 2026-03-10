import {
  parseAvlData as _parseAvlData,
  bigtolittlejson as _bigtolittlejson,
} from "../lib/fmb225parser.js";
import { createServer } from "net";
const port = 1794;
const host = "127.0.0.1";
// const host = "82.29.166.34";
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
        const now = new Date();
        const currentTime = now.toLocaleTimeString();
        console.log("Hex in at " + currentTime);

        try {
          const parsedResult = _parseAvlData(hexString);
          var json;
          if (parsedResult === null) {
            console.log(
              "Parsed result is null. Skipping database insertion and response.",
            );
          } else {
            var cnt = parsedResult.meta.avlCount;
            var cntstr = cnt.toString(16);
            const paddedHexString = cntstr.padStart(8, "0");
            const responseBuffer1 = Buffer.from(paddedHexString, "hex");
            console.log("Out: ");
            console.log(responseBuffer1);
            sock.write(responseBuffer1);

            const hexResponseStrings =
              // "00000000000000100C010E0000000801030000000305CB0100001181";            //for slave ID 1
              // "00000000000000100C010E0000000802030000000305F80100001181";            //for slave ID 2
              // "00000000000000100C010E0000000803030000000304290100001181";            //for slave ID 3
              // "00000000000000100C010E00000008010620080019C2020100001181";            //for slave ID 1 display
              "00000000000000170C010E0000000F01102006000306002000210022FC8B0100007420"; //for slave ID 1 display with multiple parameters
            const responseBuffers = Buffer.from(hexResponseStrings, "hex");
            sock.write(responseBuffers);
            console.log("RS485 REQ SENT ");
            console.log(responseBuffers);
          }
        } catch (error) {
          console.error("An error occurred while processing data:", error);
          console.log(hexString);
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
