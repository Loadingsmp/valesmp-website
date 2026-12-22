import net from "node:net";

const varint = (n) => {
  const out = [];
  do {
    let b = n & 127;
    n >>>= 7;
    if (n) b |= 128;
    out.push(b);
  } while (n);
  return Buffer.from(out);
};

function read(buf, at) {
  let n = 0;
  for (let i = 0; i < 5; i++) {
    if (at + i >= buf.length) return null;
    n |= (buf[at + i] & 127) << (7 * i);
    if (!(buf[at + i] & 128)) return [n, at + i + 1];
  }
  throw new Error("Bad number");
}

const packet = (...parts) => {
  const all = Buffer.concat(parts);
  return Buffer.concat([varint(all.length), all]);
};

export function hello(host, port) {
  const name = Buffer.from(host);
  const p = Buffer.alloc(2);
  p.writeUInt16BE(port);
  return Buffer.concat([packet(varint(0), varint(767), varint(name.length), name, p, varint(1)), packet(varint(0))]);
}

export function answer(buf) {
  const size = read(buf, 0);
  if (!size || buf.length < size[1] + size[0]) return null;
  const id = read(buf, size[1]);
  const text = read(buf, id[1]);
  return JSON.parse(buf.subarray(text[1], text[1] + text[0]).toString("utf8"));
}

export function ping(host, port, name = host, wait = 3500) {
  return new Promise((done, fail) => {
    let got = Buffer.alloc(0);
    const s = net.connect({ host, port });
    const end = (e, v) => {
      s.destroy();
      if (e) fail(e);
      else done(v);
    };
    s.setTimeout(wait, () => end(new Error("timeout")));
    s.on("error", (e) => end(e));
    s.on("connect", () => s.write(hello(name, port)));
    s.on("data", (d) => {
      got = Buffer.concat([got, d]);
      try {
        const v = got.length > 2000000 ? {} : answer(got);
        if (v) end(null, v);
      } catch (e) {
        end(e);
      }
    });
  });
}
