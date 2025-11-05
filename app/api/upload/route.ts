import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const file = body?.file;
    if (!file)
      return NextResponse.json({ error: "No file provided" }, { status: 400 });

    const cloudName =
      process.env.CLOUDINARY_CLOUD_NAME ||
      "";
    const uploadPreset =
      process.env.UPLOAD_PRESET ||
      "";
  
    if (!cloudName || !uploadPreset) {
      return NextResponse.json(
        { error: "Cloudinary configuration missing on server" },
        { status: 500 }
      );
    }

    const filename = body?.filename || "";
    const sanitized = filename ? filename.replace(/[\\/]/g, "_") : "";

    const params = new URLSearchParams();
    params.append("file", file);
    params.append("upload_preset", uploadPreset);
    if (sanitized) {
      params.append("filename_override", sanitized);
    }

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      {
        method: "POST",
        body: params,
        headers: {
          "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
        },
      }
    );

    const data = await res.json();
    if (!res.ok) {
      return NextResponse.json(
        { error: "Cloudinary upload failed", detail: data },
        { status: 500 }
      );
    }

    return NextResponse.json(data);
  } catch (err) {
    console.error("Upload route error", err);
    return NextResponse.json(
      { error: (err as Error).message || "Unknown error" },
      { status: 500 }
    );
  }
}
