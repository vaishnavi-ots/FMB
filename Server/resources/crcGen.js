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

const input = "01 10 20 09 00 03 06 00 20 00 21 00 22";
const result = crc16Modbus(input);
const output = input + " " + result.modbusFormat;
let noSpaces = output.replace(/\s/g, "");
const responseBuffers = Buffer.from(noSpaces, "hex");
const hex = output
  .split(" ")
  .map((b) => "0x" + b)
  .join(" ");

console.log("Modbus CRC bytes:", result.modbusFormat);
console.log("For Command: " + noSpaces);
console.log("For RealTerm: " + hex);
console.log("For Buffer logic: ");
console.log(responseBuffers);
