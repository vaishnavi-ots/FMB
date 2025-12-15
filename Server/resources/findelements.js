// Example usage:
const largeNestedJson = {
  _id: {
    $oid: "69294a48fe14fdd32ca12f8f",
  },
  meta: {
    preamble: 0,
    avlLength: 102,
    codecId: 142,
    avlCount: 1,
  },
  records: [
    {
      header: {
        timestamp: 1764313643000,
        date: "2025-11-28T07:07:23.000Z",
        priority: 0,
      },
      gps: {
        longitude: 0,
        latitude: 0,
        altitude: 0,
        angle: 0,
        satellites: 0,
        speed: 0,
      },
      event: {
        eventId: 240,
        eventName: "Movement",
        elementCount: 16,
      },
      io: {
        oneByte: {
          count: 7,
          elements: [
            {
              id: 239,
              name: "Ignition",
              value: 0,
            },
            {
              id: 240,
              name: "Movement",
              value: 1,
            },
            {
              id: 21,
              name: "GSM Signal",
              value: 5,
            },
            {
              id: 200,
              name: "Sleep mode",
              value: 0,
            },
            {
              id: 69,
              name: "GNSS Status",
              value: 2,
            },
            {
              id: 10804,
              name: "EYE Humidity 1",
              value: 65,
            },
            {
              id: 10805,
              name: "EYE Humidity 2",
              value: 64,
            },
          ],
        },
        twoByte: {
          count: 7,
          elements: [
            {
              id: 181,
              name: "GNSS PDOP",
              value: 0,
            },
            {
              id: 182,
              name: "GNSS HDOP",
              value: 0,
            },
            {
              id: 66,
              name: "External voltage",
              value: 11971,
            },
            {
              id: 67,
              name: "Battery voltage",
              value: 0,
            },
            {
              id: 68,
              name: "Battery current",
              value: 0,
            },
            {
              id: 10800,
              name: "EYE Temperature 1",
              value: 2329,
            },
            {
              id: 10801,
              name: "EYE Temperature 2",
              value: 2326,
            },
          ],
        },
        fourByte: {
          count: 2,
          elements: [
            {
              id: 241,
              name: "Active GSM operator",
              value: 40445,
            },
            {
              id: 16,
              name: "Total Odometer",
              value: 7000,
            },
          ],
        },
        eightByte: {
          count: 0,
          elements: [],
        },
        xByte: {
          count: 0,
          elements: [],
        },
      },
    },
  ],
  footer: {
    recordCount2: 1,
    crc: 42778,
    remainingBytes: 0,
  },
};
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

dataarray = [];
arr = [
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

console.log(dataarray);
