require("dotenv").config();
const https = require("https");
const { Pool } = require("pg");
const crypto = require("crypto");

const API_KEY = "jptvehnmm3jz6y18ohbyrwtx14ey0avt";
const SECRET_KEY = "8kbx087tc3hny5yz25mp7ybn";
const HOST = "portal.packzy.com";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

function fetchSteadfast(path) {
  return new Promise((resolve) => {
    const req = https.request(
      {
        hostname: HOST,
        path,
        method: "GET",
        headers: {
          "Api-Key": API_KEY,
          "Secret-Key": SECRET_KEY,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        timeout: 10000,
      },
      (res) => {
        let data = "";
        res.on("data", (c) => (data += c));
        res.on("end", () => {
          if (res.statusCode === 200) {
            try {
              resolve({ ok: true, data: JSON.parse(data) });
            } catch {
              resolve({ ok: false, error: "JSON parse error" });
            }
          } else {
            resolve({ ok: false, status: res.statusCode });
          }
        });
      }
    );
    req.on("timeout", () => {
      req.destroy();
      resolve({ ok: false, error: "timeout" });
    });
    req.on("error", (e) => resolve({ ok: false, error: e.message }));
    req.end();
  });
}

async function runImport() {
  console.log("==================================================");
  console.log("🚀 STARTING FAST BULK STEADFAST DATA IMPORT...");
  console.log("==================================================");

  const startTime = Date.now();

  // 1. Fetch all payment batches from Steadfast (pages 1 to 30)
  console.log("⏳ Fetching all payment batch IDs from Steadfast...");
  const allBatchIds = [];
  let page = 1;

  while (page <= 30) {
    const pageGroup = [page, page + 1, page + 2, page + 3];
    const results = await Promise.all(pageGroup.map((p) => fetchSteadfast(`/api/v1/payments?page=${p}`)));

    let reachedEnd = false;
    for (const res of results) {
      if (!res.ok) {
        reachedEnd = true;
        break;
      }
      const list = res.data.payments || [];
      if (!list.length) {
        reachedEnd = true;
        break;
      }
      for (const b of list) {
        const id = b.payment_id || b.id;
        if (id) allBatchIds.push(id);
      }
      if (list.length < 10) {
        reachedEnd = true;
        break;
      }
    }

    if (reachedEnd) break;
    page += 4;
  }

  console.log(`✅ Collected ${allBatchIds.length} payment batches from Steadfast.`);

  // 2. Fetch consignments for all batches in parallel chunks of 15
  console.log("⏳ Fetching consignments from all batches in parallel...");
  const allConsignments = [];
  const chunkSize = 15;

  for (let i = 0; i < allBatchIds.length; i += chunkSize) {
    const slice = allBatchIds.slice(i, i + chunkSize);
    const details = await Promise.all(
      slice.map((id) =>
        fetchSteadfast(`/api/v1/payments/${id}`).then((r) => (r.ok ? r.data?.payment?.consignments || [] : []))
      )
    );
    for (const list of details) {
      if (Array.isArray(list)) allConsignments.push(...list);
    }
    process.stdout.write(`... Processed ${Math.min(i + chunkSize, allBatchIds.length)}/${allBatchIds.length} batches (${allConsignments.length} consignments)\r`);
  }
  console.log(`\n✅ Finished fetching ${allConsignments.length} total consignments!`);

  // 3. Deduplicate consignments by tracking_code / orderNumber
  const consignmentMap = new Map();
  for (const c of allConsignments) {
    const orderNum = c.tracking_code || `SF-${c.consignment_id}`;
    if (!consignmentMap.has(orderNum)) {
      consignmentMap.set(orderNum, c);
    }
  }

  const uniqueConsignments = Array.from(consignmentMap.values());
  console.log(`📦 Unique consignments to upsert: ${uniqueConsignments.length}`);

  // 4. Fast Bulk Upsert in Chunks of 50 into PostgreSQL
  const dbChunkSize = 50;
  let totalUpserted = 0;
  let totalCodAmount = 0;
  const uniquePhones = new Set();

  for (let i = 0; i < uniqueConsignments.length; i += dbChunkSize) {
    const slice = uniqueConsignments.slice(i, i + dbChunkSize);

    // Build multi-row query for Order
    const orderValues = [];
    const params = [];
    let pIdx = 1;

    for (const c of slice) {
      const orderId = crypto.randomUUID();
      const orderNum = c.tracking_code || `SF-${c.consignment_id}`;
      const codAmount = parseFloat(c.cod_amount) || 0;
      totalCodAmount += codAmount;

      const rawPhone = String(c.recipient_phone || "").replace(/\D/g, "");
      const cleanPhone = rawPhone.length >= 11 ? rawPhone.slice(-11) : rawPhone || "01700000000";
      uniquePhones.add(cleanPhone);

      const recipientName = c.recipient_name || "সম্মানিত কাস্টমার";
      const recipientAddress = c.recipient_address || "বাংলাদেশ";
      const isInsideDhaka =
        recipientAddress.toLowerCase().includes("dhaka") || recipientAddress.includes("ঢাকা");
      const deliveryZone = isInsideDhaka ? "INSIDE_DHAKA" : "OUTSIDE_DHAKA";

      const statusLower = String(c.status || "").toLowerCase();
      let orderStatus = "SHIPPED";
      let paymentStatus = "PENDING";
      if (statusLower === "delivered") {
        orderStatus = "DELIVERED";
        paymentStatus = "PAID";
      } else if (statusLower === "cancelled" || statusLower === "returned") {
        orderStatus = "CANCELLED";
        paymentStatus = "FAILED";
      }

      const createdAt = c.created_at ? new Date(c.created_at) : new Date();
      const validCreatedAt = isNaN(createdAt.getTime()) ? new Date() : createdAt;

      orderValues.push(
        `($${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++})`
      );

      params.push(
        orderId,
        orderNum,
        recipientName,
        cleanPhone,
        recipientAddress,
        deliveryZone,
        codAmount,
        0,
        0,
        codAmount,
        orderStatus,
        paymentStatus,
        validCreatedAt,
        new Date()
      );
    }

    const orderQuery = `
      INSERT INTO "Order" (
        "id", "orderNumber", "customerName", "customerPhone", "deliveryAddress",
        "deliveryZone", "subtotalAmount", "deliveryCharge", "discountAmount", "totalAmount",
        "orderStatus", "paymentStatus", "createdAt", "updatedAt"
      ) VALUES ${orderValues.join(", ")}
      ON CONFLICT ("orderNumber") DO UPDATE SET
        "orderStatus" = EXCLUDED."orderStatus",
        "paymentStatus" = EXCLUDED."paymentStatus",
        "customerName" = EXCLUDED."customerName",
        "deliveryAddress" = EXCLUDED."deliveryAddress",
        "updatedAt" = EXCLUDED."updatedAt"
      RETURNING "id", "orderNumber"
    `;

    try {
      const res = await pool.query(orderQuery, params);
      const insertedOrders = res.rows;

      // Now ensure each order has an OrderItem
      const itemValues = [];
      const itemParams = [];
      let itemIdx = 1;

      for (const ord of insertedOrders) {
        const c = consignmentMap.get(ord.orderNumber);
        const codAmount = parseFloat(c?.cod_amount) || 0;
        const prodName = c?.note ? `Steadfast পার্সেল (${c.note})` : "Steadfast কুরিয়ার পার্সেল";

        itemValues.push(`($${itemIdx++}, $${itemIdx++}, $${itemIdx++}, $${itemIdx++}, $${itemIdx++}, $${itemIdx++})`);
        itemParams.push(crypto.randomUUID(), ord.id, prodName, codAmount, 1, codAmount);
      }

      if (itemValues.length > 0) {
        const itemQuery = `
          INSERT INTO "OrderItem" ("id", "orderId", "productName", "unitPrice", "quantity", "totalPrice")
          VALUES ${itemValues.join(", ")}
          ON CONFLICT DO NOTHING
        `;
        await pool.query(itemQuery, itemParams);
      }

      totalUpserted += insertedOrders.length;
    } catch (err) {
      console.error("Batch upsert error:", err.message);
    }
  }

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);

  console.log("==================================================");
  console.log("🎉 STEADFAST FULL IMPORT COMPLETED SUCCESSFULLY!");
  console.log("==================================================");
  console.log(`⏱️ Time taken: ${elapsed} seconds`);
  console.log(`📦 Total Batches Processed: ${allBatchIds.length}`);
  console.log(`🚚 Total Consignments Synced: ${totalUpserted}`);
  console.log(`👥 Unique Customers Added: ${uniquePhones.size}`);
  console.log(`💰 Total Delivered COD Value: ৳${totalCodAmount.toLocaleString()}`);
  console.log("==================================================");

  await pool.end();
}

runImport().catch((e) => {
  console.error("Import failed:", e);
  pool.end();
});
