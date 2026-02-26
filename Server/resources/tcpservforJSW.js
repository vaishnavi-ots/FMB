import {
  parseAvlData as _parseAvlData,
  bigtolittlejson as _bigtolittlejson,
} from "../lib/fmb225parser.js";
import { createServer } from "net";
import { MongoClient } from "mongodb";

const client = new MongoClient("mongodb://127.0.0.1:26045/");
const port = 9001;
// const host = "127.0.0.1";
const host = "148.135.137.244";
const server = createServer();
server.listen(port, host, () => {
  console.log("TCP Server is running on port " + port + ".");
});

let sockets = [];

server.on("connection", function (sock) {
  // console.log("CONNECTED: " + sock.remoteAddress + ":" + sock.remotePort);
  sockets.push(sock);

  sock.on("data", async function (data) {
    console.log(data);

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
