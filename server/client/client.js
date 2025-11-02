const WebSocket = require("./node_modules/ws");


const socket = new WebSocket("ws://localhost:8080/ws");

socket.addEventListener("open", event => {
    console.log("connected!");
    socket.send(JSON.stringify({
        "container": "setup",
        "process_id": 1,
        "filters": []
    }));
});

socket.addEventListener("message", event => {
    console.log("recieved:", event.data);
});

socket.addEventListener("error", event => {
    console.log("error:", event.error);
});

socket.addEventListener("close", event => {
    console.log("socket connection closed!", event.code, event.reason);
});

setTimeout(() => {
    socket.close();
}, 5000);
