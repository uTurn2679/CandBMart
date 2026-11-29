import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

const STEADFAST_BASE_URL = "https://portal.packzy.com/api/v1";

interface SteadfastDeliveryItem {
  consignment_id: number;
  invoice: string;
  tracking_code: string;
  recipient_name: string;
  recipient_phone: string;
  recipient_address: string;
  cod_amount: number;
  status: string;
  note: string;
  created_at: string;
  updated_at: string;
  payment_id: string;
  payment_method: string;
}

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "ADMIN" && user.role !== "MODERATOR")) {
      return NextResponse.json({ error: "Unauthorized access." }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const queryPage = parseInt(searchParams.get("page") || "1", 10);
    const querySearch = (searchParams.get("search") || "").trim().toLowerCase();

    // 1. Get credentials from DB or defaults
    let apiKey = "jptvehnmm3jz6y18ohbyrwtx14ey0avt";
    let secretKey = "8kbx087tc3hny5yz25mp7ybn";

    try {
      const apiKeySetting = await prisma.systemSetting.findUnique({
        where: { key: "STEADFAST_API_KEY" },
      });
      const secretKeySetting = await prisma.systemSetting.findUnique({
        where: { key: "STEADFAST_SECRET_KEY" },
      });
      if (apiKeySetting?.value) apiKey = apiKeySetting.value.trim();
      if (secretKeySetting?.value) secretKey = secretKeySetting.value.trim();
    } catch {}

    const headers = {
      "Api-Key": apiKey,
      "Secret-Key": secretKey,
      "Content-Type": "application/json",
      Accept: "application/json",
    };

    // 2. Fetch Live Balance
    let currentBalance = 0;
    try {
      const balanceRes = await fetch(`${STEADFAST_BASE_URL}/get_balance`, {
        method: "GET",
        headers,
        next: { revalidate: 30 },
      });
      if (balanceRes.ok) {
        const balanceJson = await balanceRes.json();
        currentBalance = Number(balanceJson.current_balance || 0);
      }
    } catch (balErr) {
      console.warn("Failed to fetch balance from Steadfast:", balErr);
    }

    // 3. Fetch summary of all payment batches across first 25 pages in parallel
    // To calculate lifetime COD, total charges, total settled amount
    let totalBatches = 0;
    let totalCodAmount = 0;
    let totalCharges = 0;
    let totalPaidOut = 0;
    let allBatchesList: any[] = [];

    // Fetch pages 1 to 25 concurrently in chunks of 5
    let chunkStart = 1;
    while (chunkStart <= 25) {
      const pageNumbers = [chunkStart, chunkStart + 1, chunkStart + 2, chunkStart + 3, chunkStart + 4];
      const pageResponses = await Promise.all(
        pageNumbers.map((p) =>
          fetch(`${STEADFAST_BASE_URL}/payments?page=${p}`, {
            method: "GET",
            headers,
            next: { revalidate: 60 },
          }).then((r) => (r.ok ? r.json() : { payments: [] })).catch(() => ({ payments: [] }))
        )
      );

      let reachedEnd = false;
      for (const res of pageResponses) {
        const list = Array.isArray(res.payments)
          ? res.payments
          : Array.isArray(res.payments?.data)
          ? res.payments.data
          : [];

        if (!list || list.length === 0) {
          reachedEnd = true;
          break;
        }

        allBatchesList.push(...list);
        if (list.length < 10) {
          reachedEnd = true;
          break;
        }
      }

      if (reachedEnd) break;
      chunkStart += 5;
    }

    totalBatches = allBatchesList.length;
    for (const b of allBatchesList) {
      totalCodAmount += parseFloat(b.amount || 0);
      totalCharges += parseFloat(b.charges || 0);
      totalPaidOut += parseFloat(b.total || 0);
    }

    // 4. For detailed consignment deliveries: fetch consignments for the current requested page
    // Each page inspects 3-5 batches to provide a rich list of deliveries
    const batchesPerPage = 4;
    const startIdx = (queryPage - 1) * batchesPerPage;
    const pagedBatches = allBatchesList.slice(startIdx, startIdx + batchesPerPage);

    const detailedBatchData = await Promise.all(
      pagedBatches.map(async (b) => {
        const bId = b.payment_id || b.id;
        if (!bId) return [];
        try {
          const bRes = await fetch(`${STEADFAST_BASE_URL}/payments/${bId}`, {
            method: "GET",
            headers,
            next: { revalidate: 120 },
          });
          if (!bRes.ok) return [];
          const bJson = await bRes.json();
          const consignments = bJson.payment?.consignments || [];
          return consignments.map((c: any) => ({
            consignment_id: c.consignment_id,
            invoice: c.invoice || `INV-${c.consignment_id}`,
            tracking_code: c.tracking_code || "",
            recipient_name: c.recipient_name || "সম্মানিত গ্রাহক",
            recipient_phone: c.recipient_phone || "",
            recipient_address: c.recipient_address || "বাংলাদেশ",
            cod_amount: parseFloat(c.cod_amount) || 0,
            status: c.status || "delivered",
            note: c.note || "",
            created_at: c.created_at,
            updated_at: c.updated_at,
            payment_id: b.payment_id,
            payment_method: b.method || "Nagad",
          }));
        } catch {
          return [];
        }
      })
    );

    let deliveries: SteadfastDeliveryItem[] = detailedBatchData.flat();

    // Filter by search query if specified
    if (querySearch) {
      deliveries = deliveries.filter(
        (d) =>
          d.recipient_phone.toLowerCase().includes(querySearch) ||
          d.recipient_name.toLowerCase().includes(querySearch) ||
          d.tracking_code.toLowerCase().includes(querySearch) ||
          d.invoice.toLowerCase().includes(querySearch) ||
          d.recipient_address.toLowerCase().includes(querySearch)
      );
    }

    const totalPages = Math.ceil(allBatchesList.length / batchesPerPage);

    return NextResponse.json({
      success: true,
      summary: {
        currentBalance,
        totalCodAmount,
        totalCharges,
        totalPaidOut,
        totalBatches,
        estimatedTotalDeliveries: totalBatches * 3, // average ~3-4 consignments per batch
      },
      pagination: {
        page: queryPage,
        totalPages: totalPages || 1,
        totalBatches,
      },
      deliveries,
      recentBatches: allBatchesList.slice(0, 10).map((b) => ({
        payment_id: b.payment_id,
        amount: parseFloat(b.amount || 0),
        charges: parseFloat(b.charges || 0),
        total: parseFloat(b.total || 0),
        method: b.method,
        status_label: b.status_label,
        paid_at: b.paid_at || b.created_at,
      })),
    });
  } catch (error: any) {
    console.error("Steadfast ledger route error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to load Steadfast ledger." },
      { status: 500 }
    );
  }
}
