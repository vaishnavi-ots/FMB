export function parseAvlData(hexData) {
  const avlIdMap = {
    1: "Digital Input 1",
    2: "Digital Input 2",
    3: "Digital Input 3",
    6: "Analog Input 2",
    9: "Analog Input 1",
    16: "Total Odometer",
    21: "GSM Signal",
    66: "External voltage",
    67: "Battery voltage",
    68: "Battery current",
    69: "GNSS Status",
    80: "Data mode",
    113: "Battery level",
    179: "Digital Output 1",
    180: "Digital Output 2",
    181: "GNSS PDOP",
    182: "GNSS HDOP",
    200: "Sleep mode",
    201: "LLS 1 Fuel Level",
    206: "GSM area code",
    207: "RFID",
    236: "Alarm",
    237: "Network type",
    238: "User Id",
    239: "Ignition",
    240: "Movement",
    241: "Active GSM operator",
    380: "Digital Output 3",
    385: "Beacon",
    391: "Private mode",
    548: "Advanced BLE Beacon data",
    622: "Frequency DIN 1",
    623: "Frequency DIN 2",
    10800: "EYE Temperature 1",
    10801: "EYE Temperature 2",
    10802: "EYE Temperature 3",
    10803: "EYE Temperature 4",
    10804: "EYE Humidity 1",
    10805: "EYE Humidity 2",
    10806: "EYE Humidity 3",
    10807: "EYE Humidity 4",
    10808: "EYE Magnet 1",
    10809: "EYE Magnet 2",
    10810: "EYE Magnet 3",
    10811: "EYE Magnet 4",
    10820: "EYE low battery 1",
    10821: "EYE low battery 2",
    10822: "EYE low battery 3",
    10823: "EYE low battery 4",
  };

  function hexToBytes(hex) {
    const bytes = [];
    for (let i = 0; i < hex.length; i += 2) {
      bytes.push(parseInt(hex.substr(i, 2), 16));
    }
    return bytes;
  }

  function readIntBE(bytesArray) {
    return parseInt(
      bytesArray.map((b) => b.toString(16).padStart(2, "0")).join(""),
      16
    );
  }

  function resolve(elements) {
    return elements.map((e) => {
      let value = e.value;

      // Apply multiplier for Temperature sensors (10800–10803)
      if (e.id >= 10800 && e.id <= 10803) {
        value = value * 0.01;
      }

      return {
        id: e.id,
        name: avlIdMap[e.id] || "Unknown Parameter",
        value,
      };
    });
  }

  const bytes = hexToBytes(hexData);
  let offset = 0;

  const preamble = readIntBE(bytes.slice(offset, offset + 4));
  offset += 4;
  const avlLength = readIntBE(bytes.slice(offset, offset + 4));
  offset += 4;
  const codecId = bytes[offset++];
  const avlCount = bytes[offset++];

  const records = [];

  // Parse each AVL data record
  for (let recordIndex = 0; recordIndex < avlCount; recordIndex++) {
    const timestamp = readIntBE(bytes.slice(offset, offset + 8));
    offset += 8;
    const date = new Date(timestamp);
    const priority = bytes[offset++];
    const longitude = readIntBE(bytes.slice(offset, offset + 4)) / 10000000;
    offset += 4;
    const latitude = readIntBE(bytes.slice(offset, offset + 4)) / 10000000;
    offset += 4;
    const altitude = readIntBE(bytes.slice(offset, offset + 2));
    offset += 2;
    const angle = readIntBE(bytes.slice(offset, offset + 2));
    offset += 2;
    const satellites = bytes[offset++];
    const speed = readIntBE(bytes.slice(offset, offset + 2));
    offset += 2;
    const eventId = readIntBE(bytes.slice(offset, offset + 2));
    offset += 2;
    const elementCount = readIntBE(bytes.slice(offset, offset + 2));
    offset += 2;

    // Helper for parsing IO elements
    function parseFixedIoElements(size, label) {
      const count = readIntBE(bytes.slice(offset, offset + 2));
      offset += 2;
      const result = [];
      for (let i = 0; i < count; i++) {
        const id = readIntBE(bytes.slice(offset, offset + 2));
        offset += 2;
        const value = readIntBE(bytes.slice(offset, offset + size));
        offset += size;
        result.push({ id, value });
      }
      return { count, elements: result };
    }

    // Parse all IO groups
    const oneByteCount = readIntBE(bytes.slice(offset, offset + 2));
    offset += 2;
    const oneByteIO = [];
    for (let i = 0; i < oneByteCount; i++) {
      const id = readIntBE(bytes.slice(offset, offset + 2));
      offset += 2;
      const value = bytes[offset++];
      oneByteIO.push({ id, value });
    }

    const twoByteIO = parseFixedIoElements(2, "twoByte");
    const fourByteIO = parseFixedIoElements(4, "fourByte");
    const eightByteIO = parseFixedIoElements(8, "eightByte");

    // X-byte IO elements
    const xByteCount = readIntBE(bytes.slice(offset, offset + 2));
    offset += 2;
    const xByteIO = [];
    for (let i = 0; i < xByteCount; i++) {
      const id = readIntBE(bytes.slice(offset, offset + 2));
      offset += 2;
      const len = readIntBE(bytes.slice(offset, offset + 2));
      offset += 2;
      const valueBytes = bytes.slice(offset, offset + len);
      offset += len;
      const valueHex = valueBytes
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");

      // If there's at least one byte, split it into currentPart and totalParts
      let currentPart,
        totalParts,
        major1,
        minor1 = null;
      let beaconFlags1,
        beaconUUID1,
        rssi1 = null;
      if (valueBytes.length >= 1) {
        const firstByteHex = valueHex.slice(0, 2); // first byte as hex
        currentPart = firstByteHex[0]; // high nibble (first hex char)
        totalParts = firstByteHex[1]; // low nibble (second hex char)
      }
      // Second byte (beacon flags #1)
      if (valueBytes.length >= 2) {
        beaconFlags1 = valueHex.slice(2, 4); // next 2 hex chars
        beaconUUID1 = valueHex.slice(4, 36);
        major1 = valueHex.slice(36, 40);
        minor1 = valueHex.slice(40, 44);
        rssi1 = valueHex.slice(44, 46);
      }

      const parsedValue = {
        length: len,
        valueHex,
        currentPart,
        totalParts,
        beaconFlags1,
        beaconUUID1,
        major1,
        minor1,
        rssi1,
      };
      xByteIO.push({
        id,
        name: avlIdMap[id] || "Unknown Variable IO",
        length: len,
        valueHex,
        value: parsedValue,
      });
    }

    records.push({
      header: {
        timestamp,
        date: date.toISOString(),
        priority,
      },
      gps: { longitude, latitude, altitude, angle, satellites, speed },
      event: {
        eventId,
        eventName: avlIdMap[eventId] || "Unknown",
        elementCount,
      },
      io: {
        oneByte: { count: oneByteCount, elements: resolve(oneByteIO) },
        twoByte: {
          count: twoByteIO.count,
          elements: resolve(twoByteIO.elements),
        },
        fourByte: {
          count: fourByteIO.count,
          elements: resolve(fourByteIO.elements),
        },
        eightByte: {
          count: eightByteIO.count,
          elements: resolve(eightByteIO.elements),
        },
        xByte: { count: xByteCount, elements: xByteIO },
      },
    });
  }

  // Read tail
  const recordCount2 = bytes[offset++];
  const crc = readIntBE(bytes.slice(offset, offset + 4));
  offset += 4;

  return {
    meta: {
      preamble,
      avlLength,
      codecId,
      avlCount,
    },
    records,
    footer: {
      recordCount2,
      crc,
      remainingBytes: bytes.length - offset,
    },
  };
}

export function bigtolittlejson(largeNestedJson) {
  var dataarray = [];
  var arr = [
    [10800, 10804],
    [10801, 10805],
    [10802, 10806],
    [10803, 10807],
  ];
  arr.forEach((element, index) => {
    const value = findValueByIdRecursive(largeNestedJson, element[0]);
    const value1 = findValueByIdRecursive(largeNestedJson, element[1]);

    if (value !== null && value1 !== null) {
      var json = {
        room: "Room " + (index + 1),
        temp: value,
        hum: value1,
        co2: 400,
        type: "Beech",
      };
      dataarray.push(json);
    }
  });
  // console.log(dataarray);
  return dataarray;
}

function findValueByIdRecursive(obj, targetId) {
  if (obj === null || typeof obj !== "object") return null;

  // If this object has id + value, check it
  if (obj.id === targetId && "value" in obj) {
    return obj.value;
  }

  // Otherwise, recursively search inside
  for (const key in obj) {
    const result = findValueByIdRecursive(obj[key], targetId);
    if (result !== null) {
      return result;
    }
  }

  return null;
}

export function parseModbusresponse(hex) {
  // Convert hex → byte array
  const bytes = hex.match(/.{2}/g).map((b) => parseInt(b, 16));
  let o = 0;

  const read = (len) => {
    const v = bytes.slice(o, o + len);
    o += len;
    return v;
  };

  const readInt = (len) => read(len).reduce((n, b) => (n << 8) | b, 0);

  // -------- HEADER --------
  const preamble = readInt(4);
  const dataLength = readInt(4);
  const codecId = readInt(1);
  const commandQty = readInt(1);
  const commandType = readInt(1);
  const dataSize = readInt(4);

  // -------- MODBUS PAYLOAD --------
  const modbus = read(dataSize);

  const address = modbus[0];
  const functionCode = modbus[1];
  const byteCount = modbus[2];

  const registerBytes = modbus.slice(3, 3 + byteCount);

  const registers = [];
  for (let i = 0; i < registerBytes.length; i += 2) {
    registers.push({
      index: i / 2,
      hex: registerBytes
        .slice(i, i + 2)
        .map((b) => b.toString(16).padStart(2, "0"))
        .join(""),
      value: (registerBytes[i] << 8) | registerBytes[i + 1],
    });
  }

  // -------- CRC --------
  const modcrc = modbus.slice(9, 11);
  const avlTail = readInt(1);
  const avlcrc = readInt(4);

  // -------- ENV VALUES (Temp / Hum / CO₂) --------
  const get = (idx) => registers[idx]?.value ?? null;

  const temperature_c = get(0) !== null ? get(0) / 10 : null;
  const humidity_percent = get(1) !== null ? get(1) / 10 : null;
  const co2_ppm = get(2) !== null ? get(2) : null;

  const env = {
    temperature_c,
    humidity_percent,
    co2_ppm,
  };

  // -------- RESULT --------
  return {
    header: {
      preamble,
      dataLength,
      codecId,
      commandQty,
      commandType,
      dataSize,
    },

    modbus: {
      raw: modbus.map((b) => b.toString(16).padStart(2, "0")).join(""),
      address,
      functionCode,
      byteCount,
      registerCount: registers.length,
      registers,
    },

    modcrc,
    avlTail,
    avlcrc,
    env,
    parsedOk: o === bytes.length,
  };
}

// Example usage:
<<<<<<< Updated upstream
// const modbusHex =
//   "00000000000000130c01060000000b010306022f00f10515663d010000451e";
// console.log(JSON.stringify(parseModbusresponse(modbusHex), null, 2));
=======
const modbusHex = "00000000000000130c01060000000b020306021200ec04e6cedb010000451e";
console.log(JSON.stringify(parseModbusresponse(modbusHex), null, 2));
>>>>>>> Stashed changes
// const hexData = "00000000000000608e01000001994cdfea58000000000000000000000000000000000000000e000500ef0000f00000150300c800004502000700b5000000b6000000422eff004300000044000000c900002a300000000200f100009dfd001000000000000000000100003afd";
// const parsed = parseAvlData(hexData);
// console.log(JSON.stringify(parsed, null, 2));
