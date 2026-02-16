// const value = "356307042441013";

// const hexPrefix = "000F";
// const lenPrefix = value.length.toString();

// console.log(hexPrefix + value);
// console.log(lenPrefix + value);
const now = new Date();
const currentTime = now.toLocaleTimeString();
const dateString =
  now.getDate() + "/" + (now.getMonth() + 1) + "/" + now.getFullYear();
console.log("IMEI in at " + currentTime + " on " + dateString);
