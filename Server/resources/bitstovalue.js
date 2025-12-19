//humidity
// TX:01 03 00 00 00 01 84 0a
// RX:01 03 02 02 52 38 D9
// 59.40

//temperature
// TX:01 03 00 01 00 01 d5 ca
// RX:01 03 02 00 ED 78 09
// 23.7

//co2
// TX:01 03 00 02 00 01 25 ca
// RX:01 03 02 03 15 79 7B
// 789

function bytesArrayToTemperature(bytes, scale = 0.1) {
  if (!Array.isArray(bytes) || bytes.length !== 2) {
    throw new Error("Input must be an array of exactly 2 bytes");
  }

  const [highByte, lowByte] = bytes;

  // Combine high and low bytes into a 16-bit number
  let value = (highByte << 8) | lowByte;

  // Handle negative values using two's complement
  if (value & 0x8000) {
    // if MSB is 1
    value = value - 0x10000;
  }

  // Apply scaling factor
  return value * scale;
}

const allbyteArrayresp = [
  0x01, 0x03, 0x06, 0x02, 0x52, 0x00, 0xed, 0x03, 0x15, 0x33, 0xdc,
];
const allbufferFromArrayresp = Buffer.from(allbyteArrayresp);

const humarr = [allbyteArrayresp[3], allbyteArrayresp[4]];
var value = (humarr[0] << 8) | humarr[1];
value = value * 0.1;
console.log("Humidity: " + value.toFixed(1) + "%");

const temparr = [allbyteArrayresp[5], allbyteArrayresp[6]];
var temp = bytesArrayToTemperature(temparr);
console.log("Temperature: " + temp.toFixed(1) + "°C");

const co2arr = [allbyteArrayresp[7], allbyteArrayresp[8]];
var value = (co2arr[0] << 8) | co2arr[1];
console.log("CO2: " + value + " ppm");
