import { host, type Order } from "./host";

const act = host((r) => self.postMessage(r));
self.onmessage = (e: MessageEvent<Order>) => act(e.data);
