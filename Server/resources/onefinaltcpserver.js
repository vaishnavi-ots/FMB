import { createServer } from "net";

const PORT = 9786; // Define the port number for the server
let sockets = []; // Array to store socket connections

const validHexStrings = [
  "000f333533363931383434363636383039",
  "000f333533363931383434363736343835",
  "000f333533363931383434363830383931",
  "000f333533373432333735313931313435",
];

const server = createServer((socket) => {
  //   socket.id = counter++; // Assign a unique ID
  sockets.push(socket); // Add the new socket to the array
  console.log(
    `Client ${socket.id} connected from ${socket.remoteAddress}:${socket.remotePort}`,
  );

  // Handle data from the client
  socket.on("data", (data) => {
    var newData = Buffer.from(data);
    const hexString = newData.toString("hex");
    if (validHexStrings.includes(hexString)) {
      socket.id = hexString;
      const now = new Date();
      const currentTime = now.toLocaleTimeString();
      const dateString =
        now.getDate() + "/" + (now.getMonth() + 1) + "/" + now.getFullYear();
      console.log(socket.id + " Connected");
      console.log("IMEI in at " + currentTime + " on " + dateString);
    } else {
      console.log(socket.id + " Something else ");
    }
  });

  // Remove the socket when the connection ends
  socket.on("end", () => {
    // Filter out the disconnected socket
    sockets = sockets.filter((clientSocket) => clientSocket.id !== socket.id);
    console.log(`Client ${socket.id} disconnected`);
  });

  // Handle errors
  socket.on("error", (err) => {
    console.error(`Socket error for client ${socket.id}:`, err.message);
    // Error handling should also ensure socket is removed if necessary
    sockets = sockets.filter((clientSocket) => clientSocket.id !== socket.id);
  });
});

server.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
