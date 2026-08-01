import { Server as SocketIOServer } from "socket.io";
import { Server as HTTPServer } from "http";

let io: SocketIOServer | null = null;

export function initSocketServer(server: HTTPServer) {
  if (!io) {
    io = new SocketIOServer(server, {
      cors: {
        origin: "*",
        methods: ["GET", "POST", "PATCH"],
      },
    });

    io.on("connection", (socket) => {
      console.log("⚡ Socket client connected:", socket.id);

      // Join rooms by Role or Order ID
      socket.on("join_room", (room: string) => {
        socket.join(room);
        console.log(`Client ${socket.id} joined room: ${room}`);
      });

      socket.on("disconnect", () => {
        console.log("🔥 Socket client disconnected:", socket.id);
      });
    });
  }
  return io;
}

export function getIO(): SocketIOServer | null {
  return io;
}

export function broadcastEvent(room: string, event: string, payload: any) {
  if (io) {
    io.to(room).emit(event, payload);
  }
}
