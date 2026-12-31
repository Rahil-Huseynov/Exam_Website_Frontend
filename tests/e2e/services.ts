/** Stand-ins for SMTP and Epoint, on the ports the test backend is configured to use. */
import * as http from "node:http"
import * as net from "node:net"

export type Mail = { to: string; body: string };

const decodeMail = (raw: string) => {
  const [, encoding = ''] = raw.match(/Content-Transfer-Encoding: *([\w-]+)/i) ?? [];
  const body = raw.slice(raw.indexOf('\r\n\r\n') + 4);
  if (/base64/i.test(encoding)) return Buffer.from(body, 'base64').toString('utf8');
  if (!/quoted-printable/i.test(encoding)) return body;
  const bytes = body.replace(/=\r\n/g, '').replace(/=([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
  return Buffer.from(bytes, 'latin1').toString('utf8');
};

export async function fakeSmtp(port: number) {
  const mails: Mail[] = [];
  const sockets = new Set<net.Socket>();
  const server = net.createServer((socket) => {
    sockets.add(socket);
    let buffer = '';
    let data: string | null = null;
    let to = '';
    const send = (line: string) => socket.write(`${line}\r\n`);
    socket.on('error', () => {});
    socket.on('close', () => sockets.delete(socket));
    send('220 fake');
    socket.on('data', (chunk) => {
      buffer += chunk.toString('latin1');
      let end: number;
      while ((end = buffer.indexOf('\r\n')) >= 0) {
        const line = buffer.slice(0, end);
        buffer = buffer.slice(end + 2);
        if (data !== null) {
          if (line === '.') {
            mails.push({ to, body: decodeMail(Buffer.from(data, 'latin1').toString('utf8')) });
            data = null;
            send('250 queued');
          } else data += `${line.replace(/^\./, '')}\r\n`;
        } else if (/^EHLO|^HELO/i.test(line)) socket.write('250-fake\r\n250 AUTH PLAIN\r\n');
        else if (/^AUTH/i.test(line)) send('235 ok');
        else if (/^RCPT TO/i.test(line)) {
          to = line.match(/<(.*)>/)?.[1] ?? '';
          send('250 ok');
        } else if (/^DATA/i.test(line)) {
          data = '';
          send('354 go');
        } else if (/^QUIT/i.test(line)) socket.end('221 bye\r\n');
        else send('250 ok');
      }
    });
  });
  await new Promise<void>((r, fail) => server.once('error', fail).listen(port, r));
  return {
    mails,
    /** Mails are sent in the background, so wait for them to arrive. */
    async waitFor(to: string, pattern: RegExp): Promise<RegExpMatchArray> {
      for (let i = 0; i < 100; i++) {
        for (const mail of [...mails].reverse()) {
          const match = mail.to === to ? mail.body.match(pattern) : null;
          if (match) return match;
        }
        await new Promise((r) => setTimeout(r, 100));
      }
      throw new Error(`No mail for ${to} matching ${pattern}`);
    },
    close() {
      sockets.forEach((s) => s.destroy());
      server.close();
    },
  };
}

/** Stand-in for the payment gateway: accepts every request and returns a payment page address. */
export async function fakeEpoint(port: number) {
  const orders: string[] = []
  const server = http.createServer((req, res) => {
    let body = ""
    req.on("data", (c) => (body += c))
    req.on("end", () => {
      const data = new URLSearchParams(body).get("data") ?? ""
      const payload = JSON.parse(Buffer.from(data, "base64").toString() || "{}")
      orders.push(payload.order_id)
      res.writeHead(200, { "content-type": "application/json" })
      res.end(JSON.stringify({ status: "success", transaction: `te_${payload.order_id}`, redirect_url: "https://pay.invalid/x" }))
    })
  })
  await new Promise<void>((r, fail) => server.once("error", fail).listen(port, r))
  return {
    orders,
    close: () => {
      server.closeAllConnections()
      server.close()
    },
  }
}
