/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import { useState, useRef } from "react";

function LoadingOverlay({ show, label }: { show: boolean; label?: string }) {
  if (!show) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="flex items-center gap-3 rounded-xl bg-white px-4 py-3 shadow-lg">
        {/* Spinner */}
        <svg
          className="h-5 w-5 animate-spin"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4A4 4 0 008 12H4z" />
        </svg>
        <span className="text-sm text-gray-700">{label ?? "Loading..."}</span>
      </div>
    </div>
  );
}
export default function HomePage() {
  const [designer, setDesigner] = useState("");
  const [era, setEra] = useState("");
  const [images, setImages] = useState<{ image_name: string; url: string }[]>(
    []
  );
  const [response, setResponse] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [responseData, setResponseData] = useState<any | null>(null);

  const filePickerRef = useRef<HTMLInputElement | null>(null);

  const handleAddImage = () => {
    filePickerRef.current?.click();
  };

  const handleImageChange = (index: number, field: string, value: string) => {
    const newImages = [...images];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (newImages[index] as any)[field] = value;
    setImages(newImages);
  };

  const handleRemoveImage = (index: number) => {
    const newImages = [...images];
    newImages.splice(index, 1);
    setImages(newImages);
  };

  const uploadFileToServer = async (dataUrl: string, filename?: string) => {
    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ file: dataUrl, filename }),
      });
      if (!res.ok) throw new Error("Upload failed: " + res.statusText);
      const json = await res.json();
      return json;
    } catch (err) {
      console.error("Upload error", err);
      throw err;
    }
  };

  const handleAddAndUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result as string;
      try {
        setIsUploading(true);
        setImages((prev) => [
          ...prev,
          { image_name: file.name, url: "uploading..." },
        ]);
        const uploaded = await uploadFileToServer(dataUrl, file.name);
        const url = uploaded.secure_url || uploaded.url || "";
        setImages((prev) => {
          const copy = [...prev];
          const lastIndex = copy.length - 1;
          if (lastIndex >= 0) {
            (copy[lastIndex] as any).url = url;
          }
          return copy;
        });
      } catch (err) {
        setImages((prev) => prev.slice(0, -1));
        console.error("Add/upload failed", err);
      } finally {
        setIsUploading(false);
        if (e.target) e.target.value = "";
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!images) {
      const msg = "Please add images before sending the request.";
      setResponse(msg);
      setResponseData({ error: { message: msg } });
      return;
    }

    const payload = {
      client: "mobile_app_v1",
      hints: { designer: designer, era: era },
      images,
    };

    console.log("Sending payload:", payload);

    try {
      setIsSubmitting(true);
      const res = await fetch(
        "https://getbutik-image-agent-backend.ceilu9.easypanel.host/metadata/getMetadata",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-API-Key": "sk_4f92d7b9a2e54819b3c8e7a64c0fdb72",
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await res.json();
      console.log("data", data)
      if (!res.ok) {
        setResponse(JSON.stringify(data, null, 2));
        setResponseData(data);
        return;
      }

      setResponse(JSON.stringify(data, null, 2));
      setResponseData(data);
    } catch (err) {
      const msg = "Error sending request: " + (err as Error).message;
      setResponse(msg);
      setResponseData({ error: { message: msg } });
    }
    finally {
      setIsSubmitting(false);
    }
  };
  const busy = isUploading || isSubmitting;
  return (
    <main className="min-h-screen bg-gray-50 p-6">
      <LoadingOverlay
        show={busy}
        label={isUploading ? "Uploading image..." : "Processing request..."}
      />
      <div className="max-w-2xl mx-auto bg-white shadow-lg rounded-xl p-6">
        <h1 className="text-2xl font-semibold mb-4 text-center">
          Vision API Test
        </h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block font-medium mb-2">
              Designer (Hint/Optional)
            </label>
            <input
              value={designer}
              onChange={(e) => setDesigner(e.target.value)}
              className="w-full border rounded px-3 py-2 text-gray-700"
            />
          </div>

          <div>
            <label className="block font-medium mb-2">
              Era (Hint/Optional)
            </label>
            <input
              value={era}
              onChange={(e) => setEra(e.target.value)}
              className="w-full border rounded px-3 py-2 text-gray-700"
            />
          </div>

          <div>
            <label className="block font-medium mb-2">Images</label>

            {/* Image grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {images.map((img, index) => (
                <div
                  key={index}
                  className="relative flex flex-col items-center border rounded-lg p-3 bg-gray-50 shadow-sm hover:shadow-md transition"
                >
                  {/* Image preview */}
                  <img
                    src={img.url || "https://via.placeholder.com/150"}
                    alt={img.image_name || "Image"}
                    className="w-full h-32 object-cover rounded-md mb-2"
                  />

                  {/* Image name */}
                  <input
                    placeholder="Image name"
                    value={img.image_name}
                    onChange={(e) => handleImageChange(index, "image_name", e.target.value)}
                    className="w-full text-center border rounded px-2 py-1 text-gray-700 mb-2"
                  />

                  {/* Remove button */}
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(index)}
                    className="text-sm text-red-600 hover:text-red-800 transition"
                  >
                    Remove
                  </button>

                  {/* Info icon (hover shows URL) */}
                  <div className="absolute top-2 right-2 group">
                    <i className="fas fa-info-circle text-gray-500 cursor-pointer"></i>
                    <span className="absolute hidden group-hover:block bg-gray-800 text-white text-xs rounded px-2 py-1 -top-8 right-0 whitespace-nowrap">
                      {img.url || "No URL"}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Add new image */}
            <button
              type="button"
              onClick={handleAddImage}
              className="text-sm text-blue-600 mt-3 cursor-pointer"
            >
              + Add Image
            </button>

            {/* Hidden file input */}
            <input
              type="file"
              accept="image/*"
              ref={filePickerRef}
              onChange={handleAddAndUpload}
              style={{ display: "none" }}
            />
          </div>


          <div className="flex justify-end">
            <button
              type="submit"
              className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 cursor-pointer"
            >
              Send Request
            </button>
          </div>
        </form>

        {responseData && (
          <div className="mt-6">
            <h2 className="text-lg font-semibold mb-3">Response</h2>

            {responseData.error && (
              <div className="mb-4 p-3 border rounded bg-red-50">
                <div className="font-semibold text-red-700 mb-1">
                  {responseData.error.code
                    ? `${responseData.error.code} — `
                    : "Error — "}
                  {responseData.error.message || "An error occurred"}
                </div>
                {responseData.error.details?.errors && (
                  <div className="text-sm text-red-700">
                    <div className="font-medium mb-1">Details:</div>
                    <ul className="list-disc pl-5 space-y-1">
                      {responseData.error.details.errors.map(
                        (err: any, i: number) => (
                          <li key={i}>
                            <div>
                              <strong>Message:</strong> {err.msg || err.message}
                            </div>
                            {err.loc && (
                              <div>
                                <strong>Location:</strong>{" "}
                                {Array.isArray(err.loc)
                                  ? err.loc.join(" → ")
                                  : String(err.loc)}
                              </div>
                            )}
                            {err.ctx && (
                              <div>
                                <strong>Context:</strong>{" "}
                                {JSON.stringify(err.ctx)}
                              </div>
                            )}
                          </li>
                        )
                      )}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {responseData.filenames && (
              <div className="mb-4">
                <h3 className="font-semibold mb-2">Filenames</h3>
                <div className="bg-gray-50 border rounded p-3">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs text-gray-500">
                        <th className="pb-2">Original</th>
                        <th className="pb-2">Generated</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Array.isArray(responseData.filenames)
                        ? responseData.filenames.map((f: any) => (
                          <tr
                            key={
                              f.original_name ||
                              f.original ||
                              JSON.stringify(f)
                            }
                            className="odd:bg-white even:bg-gray-100"
                          >
                            <td className="py-1 align-top break-words">
                              {f.original_name ?? f.original ?? "-"}
                            </td>
                            <td className="py-1 align-top break-words">
                              {String(
                                f.generated_filename ?? f.generated ?? "-"
                              )}
                            </td>
                          </tr>
                        ))
                        : Object.entries(responseData.filenames).map(
                          ([orig, gen]) => (
                            <tr
                              key={orig}
                              className="odd:bg-white even:bg-gray-100"
                            >
                              <td className="py-1 align-top break-words">
                                {orig}
                              </td>
                              <td className="py-1 align-top break-words">
                                {String(gen)}
                              </td>
                            </tr>
                          )
                        )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {responseData.furniture_metadata && (
              <div className="mb-4">
                <h3 className="font-semibold mb-2">Furniture metadata</h3>
                <div className="bg-gray-50 border rounded p-3 space-y-2 text-sm">
                  {Object.entries(responseData.furniture_metadata).map(([k, v]) => {
                    // Handle null or undefined
                    if (v === null || v === undefined || v === "") {
                      return (
                        <div key={k} className="flex gap-3">
                          <div className="w-40 text-gray-600">{k}</div>
                          <div className="flex-1 text-gray-800">-</div>
                        </div>
                      );
                    }

                    // Handle arrays (materials, colors)
                    if (Array.isArray(v)) {
                      return (
                        <div key={k} className="flex gap-3">
                          <div className="w-40 text-gray-600">{k}</div>
                          <div className="flex-1 text-gray-800">{v.join(", ")}</div>
                        </div>
                      );
                    }

                    // Handle nested objects (dimensions, confidence_scores)
                    if (typeof v === "object") {
                      const entries = Object.entries(v);
                      return (
                        <div key={k} className="flex flex-col gap-1">
                          <div className="font-medium text-gray-700">{k}</div>
                          <div className="ml-5 text-gray-800 space-y-1">
                            {entries.length > 0 ? (
                              entries.map(([subKey, subVal]) => (
                                <div key={subKey} className="flex gap-2">
                                  <div className="w-32 text-gray-600">{subKey}</div>
                                  <div className="flex-1">
                                    {subVal === null || subVal === undefined || subVal === ""
                                      ? "-"
                                      : String(subVal)}
                                  </div>
                                </div>
                              ))
                            ) : (
                              <div className="text-gray-600">-</div>
                            )}
                          </div>
                        </div>
                      );
                    }

                    // Handle normal values (string, number)
                    return (
                      <div key={k} className="flex gap-3">
                        <div className="w-40 text-gray-600">{k}</div>
                        <div className="flex-1 text-gray-800">{String(v)}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}


            {responseData.generated_content && (
              <div className="mb-4">
                <h3 className="font-semibold mb-2">Generated content</h3>
                <div className="bg-gray-50 border rounded p-3 text-sm">
                  {Array.isArray(responseData.generated_content) ? (
                    <ul className="list-disc pl-5 space-y-1">
                      {responseData.generated_content.map(
                        (line: any, i: number) => (
                          <li key={i}>{String(line)}</li>
                        )
                      )}
                    </ul>
                  ) : typeof responseData.generated_content === "object" ? (
                    <div className="space-y-3">
                      {responseData.generated_content.seo_keywords && (
                        <div>
                          <div className="font-medium mb-1">SEO keywords</div>
                          <div className="flex flex-wrap gap-2">
                            {responseData.generated_content.seo_keywords.map(
                              (k: string, i: number) => (
                                <span
                                  key={i}
                                  className="text-xs bg-white border rounded px-2 py-1"
                                >
                                  {k}
                                </span>
                              )
                            )}
                          </div>
                        </div>
                      )}

                      {responseData.generated_content.product_description && (
                        <div>
                          <div className="font-medium mb-1">
                            Product description
                          </div>
                          <div className="whitespace-pre-wrap text-sm">
                            {String(
                              responseData.generated_content.product_description
                            )}
                          </div>
                        </div>
                      )}

                      {responseData.generated_content.mouseover_text && (
                        <div>
                          <div className="font-medium mb-1">Mouseover text</div>
                          <div className="text-sm">
                            {String(
                              responseData.generated_content.mouseover_text
                            )}
                          </div>
                        </div>
                      )}

                      {responseData.generated_content.alt_texts && (
                        <div>
                          <div className="font-medium mb-1">Alt texts</div>
                          <div className="text-sm">
                            {Object.entries(
                              responseData.generated_content.alt_texts
                            ).map(([k, v]) => (
                              <div key={k}>
                                <strong>{k}:</strong> {String(v)}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div>{String(responseData.generated_content)}</div>
                  )}
                </div>
              </div>
            )}

            {responseData.per_image_metadata && (
              <div className="mb-4">
                <h3 className="font-semibold mb-2">Per-image metadata</h3>
                <div className="space-y-3">
                  {Object.entries(responseData.per_image_metadata).map(
                    ([imgName, meta]: [string, any]) => (
                      <div
                        key={imgName}
                        className="border rounded p-3 bg-white text-sm"
                      >
                        <div className="font-medium mb-1">{imgName}</div>
                        <div className="text-gray-600">
                          {Object.entries(meta).map(([k, v]) => (
                            <div key={k}>
                              <strong>{k}:</strong>{" "}
                              {Array.isArray(v) ? v.join(", ") : String(v)}
                            </div>
                          ))}
                        </div>
                      </div>
                    )
                  )}
                </div>
              </div>
            )}

            {responseData.image_metadata &&
              Array.isArray(responseData.image_metadata) && (
                <div className="mb-4">
                  <h3 className="font-semibold mb-2">Image metadata</h3>
                  <div className="space-y-3">
                    {responseData.image_metadata.map((meta: any) => (
                      <div
                        key={meta.image_name}
                        className="border rounded p-3 bg-white text-sm"
                      >
                        <div className="font-medium">{meta.image_name}</div>
                        <div className="text-gray-600 mt-1">
                          {meta.perspective && (
                            <div>
                              <strong>Perspective:</strong>{" "}
                              {String(meta.perspective)}
                            </div>
                          )}
                          {meta.description && (
                            <div className="mt-1">
                              <strong>Description:</strong>{" "}
                              <div className="whitespace-pre-wrap">
                                {String(meta.description)}
                              </div>
                            </div>
                          )}
                          {meta.condition && (
                            <div className="mt-1">
                              <div className="font-medium">Condition</div>
                              <div className="text-sm">
                                {Object.entries(meta.condition).map(
                                  ([ck, cv]) => (
                                    <div key={ck}>
                                      <strong>{ck}:</strong>{" "}
                                      {Array.isArray(cv)
                                        ? cv.join(", ")
                                        : String(cv)}
                                    </div>
                                  )
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            {responseData.suggestions && (
              <div className="mb-4">
                <h3 className="font-semibold mb-2">Suggestions</h3>
                <div className="bg-gray-50 border rounded p-3 text-sm">
                  <ul className="list-decimal pl-5 space-y-1">
                    {responseData.suggestions.map((s: any, i: number) => (
                      <li key={i}>{String(s)}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            <details
              className="mt-3 bg-gray-100 p-3 rounded"
              style={{ whiteSpace: "pre-wrap" }}
            >
              <summary className="cursor-pointer">Raw JSON</summary>
              <pre className="text-xs mt-2 overflow-auto max-h-72">
                {JSON.stringify(responseData, null, 2)}
              </pre>
            </details>
          </div>
        )}
      </div>
    </main>
  );
}
