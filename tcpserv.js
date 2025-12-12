import {
  parseAvlData as _parseAvlData,
  bigtolittlejson as _bigtosmol,
} from "./fmb225parser.js";
import { createServer } from "net";
import { MongoClient } from "mongodb";

const client = new MongoClient("mongodb://127.0.0.1:26045/");
const port = 4325;
// const host = "127.0.0.1";
const host = "148.135.137.244";
const server = createServer();
server.listen(port, host, () => {
  console.log("TCP Server is running on port " + port + ".");
});

let sockets = [];
const validHexStrings = [
  "000f333533363931383434363636383039",
  "000f333533363931383434363736343835",
  "000f333533363931383434363830383931",
];

server.on("connection", function (sock) {
  // console.log("CONNECTED: " + sock.remoteAddress + ":" + sock.remotePort);
  sockets.push(sock);

  sock.on("data", async function (data) {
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
      const parsedResult = _parseAvlData(hexString);
      const smolResult = _bigtosmol(parsedResult);
      // console.log(smolResult);
      // console.log(JSON.stringify(parsedResult));
      var json = {
        timestamp: new Date(),
        data: smolResult,
      };
      await client.connect();
      const query = await client.db("FMB").collection("data").insertOne(json);
      console.log(query);
      var cnt = parsedResult.meta.avlCount;
      var cntstr = cnt.toString(16);
      const paddedHexString = cntstr.padStart(8, "0");
      // const hexResponseString1 = "0000000E";
      const responseBuffer1 = Buffer.from(paddedHexString, "hex");
      console.log("Out: ");
      console.log(responseBuffer1);
      sock.write(responseBuffer1);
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
