import { expect, test } from "bun:test"
import { createServer, type Socket } from "node:net"
import { excalidrawClientCreate } from "../src/client/excalidrawClientCreate.js"
import { fakeKey } from "./excalidrawClientFake.js"

// Answers the first request of a connection and keeps it open. A second request on the same connection is
// received and then dropped without an answer, which Bun would repeat on a new connection for PUT and DELETE.
test("a dropped connection never makes a write arrive twice", async () => {
  const received: string[] = []
  const sockets = new Set<Socket>()
  const server = createServer((socket) => {
    sockets.add(socket)
    socket.on("error", () => {})
    let answered = false
    socket.on("data", (data) => {
      const line = /^(GET|POST|PUT|DELETE) [^\r\n]+/.exec(data.toString())?.[0]
      if (line === undefined) return
      received.push(line.replace(" HTTP/1.1", ""))
      if (answered) return void socket.destroy()
      answered = true
      const body = JSON.stringify({ id: "d1", name: "Plan", collectionId: null, version: 1, success: true })
      socket.write(`HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: ${body.length}\r\n\r\n${body}`)
    })
  })
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve))
  const address = server.address()
  if (address === null || typeof address === "string") return expect.unreachable()
  const client = excalidrawClientCreate({ baseUrl: `http://127.0.0.1:${address.port}`, apiKey: fakeKey })
  if (!client.success) return expect.unreachable()

  await client.data.drawings.update("d1", { name: "a" })
  await client.data.drawings.update("d2", { name: "b" })
  await client.data.drawings.delete("d3", { permanent: true })
  for (const socket of sockets) socket.destroy()
  server.close()

  expect(received).toEqual(["PUT /api/drawings/d1", "PUT /api/drawings/d2", "DELETE /api/drawings/d3"])
})
