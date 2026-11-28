import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { generateInvoicePdfBuffer } from "@/lib/pdfGenerator";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const order = await prisma.order.findFirst({
      where: {
        OR: [{ id }, { orderNumber: id }],
      },
      include: {
        items: true,
        payment: true,
      },
    });

    if (!order) {
      return new NextResponse("Order not found", { status: 404 });
    }

    const pdfBuffer = await generateInvoicePdfBuffer(order);

    const safeOrderNum = (order.orderNumber || "memo").replace(/[^a-zA-Z0-9_-]/g, "_");

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="Cash-Memo-${safeOrderNum}.pdf"`,
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0",
        "Pragma": "no-cache",
        "Expires": "0",
      },
    });
  } catch (error) {
    console.error("PDF generation route error:", error);
    return new NextResponse("Failed to generate PDF", { status: 500 });
  }
}
