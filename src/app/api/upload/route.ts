import { NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import { existsSync } from "fs";
import path from "path";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get("content-type") || "";

    // 1. Handle JSON Base64 Payload
    if (contentType.includes("application/json")) {
      const body = await request.json();
      const images: string[] = Array.isArray(body.images) ? body.images : [];
      if (images.length === 0) {
        return NextResponse.json({ error: "No images provided" }, { status: 400 });
      }

      const uploadedUrls: string[] = [];
      const uploadDir = path.join(process.cwd(), "public", "uploads", "reviews");

      let diskWritable = true;
      try {
        if (!existsSync(uploadDir)) {
          await mkdir(uploadDir, { recursive: true });
        }
      } catch {
        diskWritable = false;
      }

      for (let i = 0; i < images.length; i++) {
        const dataUrl = images[i];
        if (typeof dataUrl !== "string" || !dataUrl.startsWith("data:image/")) {
          uploadedUrls.push(dataUrl);
          continue;
        }

        if (diskWritable) {
          try {
            const matches = dataUrl.match(/^data:image\/([a-zA-Z0-9+]+);base64,(.+)$/);
            if (matches) {
              const ext = matches[1] === "jpeg" ? "jpg" : matches[1];
              const buffer = Buffer.from(matches[2], "base64");
              const filename = `rev-${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${ext}`;
              const filePath = path.join(uploadDir, filename);
              await writeFile(filePath, buffer);
              uploadedUrls.push(`/uploads/reviews/${filename}`);
              continue;
            }
          } catch (writeErr) {
            console.warn("Could not save to disk, using data URL fallback:", writeErr);
          }
        }
        // Fallback: keep optimized base64
        uploadedUrls.push(dataUrl);
      }

      return NextResponse.json({ success: true, urls: uploadedUrls });
    }

    // 2. Handle Multipart Form-Data
    const formData = await request.formData();
    const files = formData.getAll("images") as File[];

    if (!files || files.length === 0) {
      return NextResponse.json({ error: "No files provided" }, { status: 400 });
    }

    const uploadDir = path.join(process.cwd(), "public", "uploads", "reviews");
    let diskWritable = true;
    try {
      if (!existsSync(uploadDir)) {
        await mkdir(uploadDir, { recursive: true });
      }
    } catch {
      diskWritable = false;
    }

    const uploadedUrls: string[] = [];

    for (const file of files) {
      if (!file || typeof file.arrayBuffer !== "function") continue;

      if (!file.type.startsWith("image/")) continue;

      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);

      if (diskWritable) {
        try {
          const ext = path.extname(file.name) || ".jpg";
          const sanitizedName = `rev-${Date.now()}-${Math.random().toString(36).substring(2, 8)}${ext}`;
          const filePath = path.join(uploadDir, sanitizedName);
          await writeFile(filePath, buffer);
          uploadedUrls.push(`/uploads/reviews/${sanitizedName}`);
          continue;
        } catch (writeErr) {
          console.warn("Could not write file to disk, converting to base64 fallback:", writeErr);
        }
      }

      // Base64 fallback if disk is read-only
      const base64 = `data:${file.type};base64,${buffer.toString("base64")}`;
      uploadedUrls.push(base64);
    }

    return NextResponse.json({
      success: true,
      urls: uploadedUrls,
    });
  } catch (error) {
    console.error("Error uploading review images:", error);
    return NextResponse.json({ error: "Failed to upload image" }, { status: 500 });
  }
}
