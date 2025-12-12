// const net = require("net");
import net from "net";
const client = new net.Socket();
const port = 4325;
// const host = "127.0.0.1";
const host = "148.135.137.244";
// const host = "testserv.ortusolis.in";
const sampleHexData =
  "00000000000000608e01000001994cdfea58000000000000000000000000000000000000000e000500ef0000f00000150300c800004502000700b5000000b6000000422eff004300000044000000c900002a300000000200f100009dfd001000000000000000000100003afd";

client.connect(port, host, function () {
  console.log("Connected");
  client.write(sampleHexData);
});

client.on("data", function (data) {
  console.log("Server Says : " + data);
});
client.on("close", function () {
  console.log("Connection closed");
});
