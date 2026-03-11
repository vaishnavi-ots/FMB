// const value = "356307042441013";

// const hexPrefix = "000F";
// const lenPrefix = value.length.toString();

// console.log(hexPrefix + value);
// console.log(lenPrefix + value);
// const now = new Date();
// const currentTime = now.toLocaleTimeString();
// const dateString =
//   now.getDate() + "/" + (now.getMonth() + 1) + "/" + now.getFullYear();
// console.log("IMEI in at " + currentTime + " on " + dateString);

// const str = "333533373432333735313931313435";

// let result = "";
// for (let i = 1; i < str.length; i += 2) {
//   result += str[i];
// }

// console.log(result);

var today = new Date();
var date = new Date().toLocaleDateString();

console.log(today);
console.log(date);
console.log(new Date(date));
