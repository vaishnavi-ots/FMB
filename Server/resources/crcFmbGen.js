//For FMB requests
function crc16_arc(buffer) {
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

// Example usage:
const inputHex = "0C010E0000000F01102006000306002000210022FC8B01"; // your hex string
const buffer = Buffer.from(inputHex.match(/.{2}/g).map((x) => parseInt(x, 16)));

const crc = crc16_arc(buffer);
console.log("CRC =", "0x" + crc.toString(16).padStart(4, "0").toUpperCase());
