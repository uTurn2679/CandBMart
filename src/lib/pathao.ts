import prisma from "@/lib/prisma";

export interface PathaoTokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
}

export interface PathaoConfig {
  clientId: string;
  clientSecret: string;
  username: string;
  password: string;
  storeId?: string;
  webhookSecret?: string;
  isSandbox?: boolean;
}

export async function getPathaoConfig(): Promise<PathaoConfig | null> {
  const settings = await prisma.systemSetting.findMany({
    where: {
      key: {
        in: [
          "PATHAO_CLIENT_ID",
          "PATHAO_CLIENT_SECRET",
          "PATHAO_USERNAME",
          "PATHAO_PASSWORD",
          "PATHAO_STORE_ID",
          "PATHAO_WEBHOOK_SECRET",
          "PATHAO_IS_SANDBOX",
        ],
      },
    },
  });

  const map: Record<string, string> = {};
  settings.forEach((s) => {
    map[s.key] = s.value;
  });

  if (!map["PATHAO_CLIENT_ID"] || !map["PATHAO_CLIENT_SECRET"]) {
    return null;
  }

  return {
    clientId: map["PATHAO_CLIENT_ID"],
    clientSecret: map["PATHAO_CLIENT_SECRET"],
    username: map["PATHAO_USERNAME"] || "",
    password: map["PATHAO_PASSWORD"] || "",
    storeId: map["PATHAO_STORE_ID"] || "",
    webhookSecret: map["PATHAO_WEBHOOK_SECRET"] || "",
    isSandbox: map["PATHAO_IS_SANDBOX"] === "true",
  };
}

export function getPathaoBaseUrl(isSandbox = false): string {
  return isSandbox
    ? "https://courier-api-sandbox.pathao.com"
    : "https://api-hermes.pathao.com";
}

// Issue or refresh access token
export async function getPathaoAccessToken(config: PathaoConfig): Promise<string | null> {
  try {
    const baseUrl = getPathaoBaseUrl(config.isSandbox);
    const res = await fetch(`${baseUrl}/aladdin/api/v1/issue-token`, {
      method: "POST",
      headers: {
        "Accept": "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        client_id: config.clientId,
        client_secret: config.clientSecret,
        grant_type: "password",
        username: config.username,
        password: config.password,
      }),
    });

    const data: PathaoTokenResponse = await res.json();
    if (res.ok && data.access_token) {
      return data.access_token;
    }

    console.error("Pathao token generation failed:", data);
    return null;
  } catch (error) {
    console.error("Error issuing Pathao token:", error);
    return null;
  }
}

// Translate Pathao status to human-readable Bangla and internal order status
export function mapPathaoStatusToInternal(pathaoStatus: string): {
  orderStatus: "PENDING" | "PROCESSING" | "SHIPPED" | "DELIVERED" | "CANCELLED";
  paymentStatus?: "PAID" | "PENDING";
  banglaTitle: string;
  banglaDetail: string;
} {
  const normalized = (pathaoStatus || "").toLowerCase().replace(/[\s_-]+/g, "");

  if (normalized.includes("delivered")) {
    return {
      orderStatus: "DELIVERED",
      paymentStatus: "PAID",
      banglaTitle: "ডেলিভারি সম্পন্ন (Delivered)",
      banglaDetail: "পার্সেলটি সফলভাবে গ্রাহকের নিকট হস্তান্তর করা হয়েছে।",
    };
  }

  if (normalized.includes("intransit") || normalized.includes("transit") || normalized.includes("outfordelivery") || normalized.includes("readyfordelivery")) {
    return {
      orderStatus: "SHIPPED",
      banglaTitle: "ডেলিভারিতে আছে / ইন-ট্রানজিট (In Transit)",
      banglaDetail: "পার্সেলটি পাঠাও হাব বা ডেলিভারি রাইডারের কাছে পৌঁছানোর পথে রয়েছে।",
    };
  }

  if (normalized.includes("picked") || normalized.includes("pickupdone") || normalized.includes("pickupassigned")) {
    return {
      orderStatus: "SHIPPED",
      banglaTitle: "কুরিয়ারে পিকআপ সম্পন্ন (Picked Up)",
      banglaDetail: "পাঠাও প্রতিনিধি মার্চেন্ট থেকে পার্সেলটি সংগ্রহ করেছে।",
    };
  }

  if (normalized.includes("return") || normalized.includes("cancelled")) {
    return {
      orderStatus: "CANCELLED",
      banglaTitle: "পার্সেল ফেরত / বাতিল (Returned/Cancelled)",
      banglaDetail: "পার্সেলটি ফেরত পাঠানো হচ্ছে অথবা ডেলিভারি বাতিল করা হয়েছে।",
    };
  }

  if (normalized.includes("onhold")) {
    return {
      orderStatus: "PROCESSING",
      banglaTitle: "হোল্ডে আছে (On Hold)",
      banglaDetail: "গ্রাহকের অনুরোধে বা যোগাযোগের সমস্যার কারণে সাময়িক স্থগিত রয়েছে।",
    };
  }

  return {
    orderStatus: "PROCESSING",
    banglaTitle: "প্রসেসিং / পাঠাওয়ে নিবন্ধিত (Processing)",
    banglaDetail: `পাঠাও কুরিয়ার স্ট্যাটাস: ${pathaoStatus}`,
  };
}
