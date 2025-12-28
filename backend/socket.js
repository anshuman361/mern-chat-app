const socketIo = (io) => {
  //Store connected users with their room information using socket.id as their key
  const connectedUsers = new Map();
  //Handle new socket connection
  io.on("connection", (socket) => {
    //get user from auth
    const user = socket.handshake.auth.user;
    console.log("User connected", user?.username);

    //!START: Join room Handler
    socket.on("join room", (groupId) => {
      socket.join(groupId);
      connectedUsers.set(socket.id, { user, room: groupId });
      //get all user
      const usersInRoom = Array.from(connectedUsers.values())
        .filter((u) => u.room === groupId)
        .map((u) => u.user);
      //emit user list
      io.in(groupId).emit("users in room", usersInRoom);
      //Broadcast notification
      socket.to(groupId).emit("notification", {
        type: "USER_JOINED",
        message: `${user?.username} has joined`,
        user: user,
      });
    });

    //!Leave room
    socket.on("leave room", (groupId) => {
      console.log(`${user?.username} leaving room:`, groupId);
      socket.leave(groupId);
      if (connectedUsers.has(socket.id)) {
        //Remove user from connected users and notify others
        connectedUsers.delete(socket.id);
        socket.to(groupId).emit("user left", user?._id);
      }
    });

    //!New message handler
    socket.on("new message", (message) => {
      socket.to(message.groupId).emit("message received", message);
    });

    //!Disconnect
    socket.on("disconnect", () => {
      console.log(`${user?.username} disconnected`);
      if (connectedUsers.has(socket.id)) {
        const userData = connectedUsers.get(socket.id);
        socket.to(userData.room).emit("user left", user?._id);
      }
    });

    //!Typing
    socket.on("typing", ({ groupId, username }) => {
      socket.to(groupId).emit("user typing", { username });
    });
    socket.on("stop typing", ({ groupId }) => {
      socket.to(groupId).emit("user stop typing", { username: user?.username });
    });
  });
};
module.exports = socketIo;
