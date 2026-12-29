const assert = require("node:assert/strict");
const http = require("node:http");
const { once } = require("node:events");
const test = require("node:test");
const cds = require("@sap/cds");
const ODataClient = require("../srv/odataClient.ts").default;

async function setup(t, response) {
  const requests = [];
  const server = http.createServer((req, res) => {
    requests.push({ method: req.method, url: req.url, headers: req.headers });
    if (req.method === "GET") {
      res.writeHead(response.status ?? 200, {
        "content-type": "application/json",
      });
      res.end(JSON.stringify(response.body));
    } else {
      res.writeHead(204);
      res.end();
    }
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const service = await cds.connect.to("warehouseOrderTest", {
    kind: "odata-v4",
    credentials: { url: `http://127.0.0.1:${server.address().port}` },
  });
  const client = Object.create(ODataClient.prototype);
  client.params = { warehouse: "WH1" };
  client.api_warehouse_order_task = service;
  client.LOG = { info() {} };
  return { client, requests };
}

test("reads the order ETag and sends it with the assignment", async (t) => {
  const etag = 'W/"order-version-1"';
  const { client, requests } = await setup(t, {
    body: { "@odata.etag": etag },
  });

  await client.assignOrderToResource("ORDER1");

  assert.equal(requests.length, 2);
  assert.equal(requests[0].method, "GET");
  assert.equal(
    requests[0].url,
    "/WarehouseOrder(EWMWarehouse='WH1',WarehouseOrder='ORDER1')",
  );
  assert.equal(requests[1].method, "POST");
  assert.equal(
    requests[1].url,
    `${requests[0].url}/SAP__self.AssignWarehouseOrder`,
  );
  assert.equal(requests[1].headers["if-match"], etag);
});

test("does not assign when the order has no ETag", async (t) => {
  const { client, requests } = await setup(t, { body: {} });

  await assert.rejects(client.assignOrderToResource("ORDER1"), /No ETag/);
  assert.deepEqual(requests.map((request) => request.method), ["GET"]);
});

test("escapes order keys in both requests", async (t) => {
  const { client, requests } = await setup(t, {
    body: { "@odata.etag": 'W/"1"' },
  });

  await client.assignOrderToResource("A'B/1");

  assert.match(requests[0].url, /WarehouseOrder='A%27%27B%2F1'/);
  assert.equal(
    requests[1].url,
    `${requests[0].url}/SAP__self.AssignWarehouseOrder`,
  );
});

test("does not assign when reading the order fails", async (t) => {
  const { client, requests } = await setup(t, {
    status: 404,
    body: { error: { message: "Order not found" } },
  });

  await assert.rejects(client.assignOrderToResource("ORDER1"));
  assert.deepEqual(requests.map((request) => request.method), ["GET"]);
});
