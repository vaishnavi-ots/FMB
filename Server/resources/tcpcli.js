// const net = require("net");
import net from "net";
const client = new net.Socket();
const port = 4325;
const host = "127.0.0.1";
// const host = "148.135.137.244";
// const host = "testserv.ortusolis.in";
// const host = "sonar.ortusolis.in";
const sampleHexData = "000f333533363931383434363636383039"; // IMEI sample data
// const sampleHexData =
//   "00000000000000608e01000001994cdfea58000000000000000000000000000000000000000e000500ef0000f00000150300c800004502000700b5000000b6000000422eff004300000044000000c900002a300000000200f100009dfd001000000000000000000100003afd"; // FMB sample data
// const sampleHexData =
//   "00000000000000130c01060000000b020306021200ec04e6cedb010000451e"; // RS485 sample data
const buffer = Buffer.from(sampleHexData, "hex");
const sampleHexData1 =
  "00000000000000608e01000001994cdfea58000000000000000000000000000000000000000e000500ef0000f00000150300c800004502000700b5000000b6000000422eff004300000044000000c900002a300000000200f100009dfd001000000000000000000100003afd"; // IMEI sample data
const buffer1 = Buffer.from(sampleHexData1, "hex");
client.connect(port, host, async function () {
  console.log("Connected");
  client.write(buffer);
  const response = await processClientRequest(buffer);
  client.write(buffer1);
});

client.on("data", function (data) {
  console.log(data);
});
client.on("close", function () {
  console.log("Connection closed");
});

async function processClientRequest(requestData) {
  return new Promise((resolve) => {
    setTimeout(() => {
      // Simulate network delay
      resolve(`Server processed delay`);
    }, 5000);
  });
}
