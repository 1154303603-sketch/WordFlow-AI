import http from "node:http";
import { handle } from "./handler.js";
const port = Number(process.env.PORT || 4173),
  host = process.env.HOST || "127.0.0.1";
http
  .createServer(handle)
  .listen(port, host, () =>
    console.log("WordFlow AI http://" + host + ":" + port),
  );
