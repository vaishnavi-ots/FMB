// var axios = require("axios");

// module.exports = {
//   otpHandler: async function (action, details) {
//     var options;
//     if (action === "issueOtp") {
//       options = {
//         method: "POST",
//         url: `https://cpaas.messagecentral.com/verification/v3/send?countryCode=91&customerId=C-CC1ECA0BBEEE43E&flowType=SMS&mobileNumber=${details.phoneNumber}`,
//         headers: {
//           authToken:
//             "eyJhbGciOiJIUzUxMiJ9.eyJzdWIiOiJDLUNDMUVDQTBCQkVFRTQzRSIsImlhdCI6MTc3MTIyNTE1NywiZXhwIjoxOTI4OTA1MTU3fQ.Hm9lFXjYaA4oCnav9_mqSkfWNt3s6g5DWzEToYQEZCB7vY3yoKWTajDGSy3YDRwtfLIbElexSISQq-ETE-CGDA",
//         },
//       };
//     } else if (action === "verifyOtp") {
//       options = {
//         method: "GET",
//         url: `https://cpaas.messagecentral.com/verification/v3/validateOtp?countryCode=91&mobileNumber=${details.phoneNumber}&verificationId=${details.verificationId}&customerId=C-CC1ECA0BBEEE43E&code=${details.Otp}`,
//         headers: {
//           authToken:
//             "eyJhbGciOiJIUzUxMiJ9.eyJzdWIiOiJDLUNDMUVDQTBCQkVFRTQzRSIsImlhdCI6MTc3MTIyNTE1NywiZXhwIjoxOTI4OTA1MTU3fQ.Hm9lFXjYaA4oCnav9_mqSkfWNt3s6g5DWzEToYQEZCB7vY3yoKWTajDGSy3YDRwtfLIbElexSISQq-ETE-CGDA",
//         },
//       };
//     }
//     let makeCall = await axios(options);
//     console.log("donecall");
//     console.log(makeCall.data);
//     if (makeCall.data.responseCode === 200) {
//       return makeCall.data.data;
//     } else {
//       return 500;
//     }
//   },
// };

import axios from "axios";

export async function otpHandler(action, details) {
  console.log("otp handler called");
  // var options;
  // if (action === "issueOtp") {
  //   options = {
  //     method: "POST",
  //     url: `https://cpaas.messagecentral.com/verification/v3/send?countryCode=91&customerId=C-CC1ECA0BBEEE43E&flowType=SMS&mobileNumber=${details.phoneNumber}`,
  //     headers: {
  //       authToken:
  //         "eyJhbGciOiJIUzUxMiJ9.eyJzdWIiOiJDLUNDMUVDQTBCQkVFRTQzRSIsImlhdCI6MTc3MTIyNTE1NywiZXhwIjoxOTI4OTA1MTU3fQ.Hm9lFXjYaA4oCnav9_mqSkfWNt3s6g5DWzEToYQEZCB7vY3yoKWTajDGSy3YDRwtfLIbElexSISQq-ETE-CGDA",
  //     },
  //   };
  // } else if (action === "verifyOtp") {
  //   options = {
  //     method: "GET",
  //     url: `https://cpaas.messagecentral.com/verification/v3/validateOtp?countryCode=91&mobileNumber=${details.phoneNumber}&verificationId=${details.verificationId}&customerId=C-CC1ECA0BBEEE43E&code=${details.Otp}`,
  //     headers: {
  //       authToken:
  //         "eyJhbGciOiJIUzUxMiJ9.eyJzdWIiOiJDLUNDMUVDQTBCQkVFRTQzRSIsImlhdCI6MTc3MTIyNTE1NywiZXhwIjoxOTI4OTA1MTU3fQ.Hm9lFXjYaA4oCnav9_mqSkfWNt3s6g5DWzEToYQEZCB7vY3yoKWTajDGSy3YDRwtfLIbElexSISQq-ETE-CGDA",
  //     },
  //   };
  // }
  // let makeCall = await axios(options);
  // console.log("donecall");
  // console.log(makeCall.data);
  // if (makeCall.data.responseCode === 200) {
  //   return makeCall.data.data;
  // } else {
  //   return 500;
  // }
}
