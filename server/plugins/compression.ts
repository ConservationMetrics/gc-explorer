import { promisify } from "node:util";
import { brotliCompress, constants, gzip } from "node:zlib";

const brotliCompressAsync = promisify(brotliCompress);
const gzipAsync = promisify(gzip);

// Node defaults to quality 11, which takes seconds on multi-megabyte map data.
const BROTLI_QUALITY = 4;

/**
 * Nitro plugin that enables brotli/gzip compression for text-like responses.
 *
 * Reads the client's Accept-Encoding header and compresses the
 * serialized response body, preferring brotli over gzip. Uses
 * Node.js built-in zlib instead of h3-compression because that
 * library only supports plaintext/HTML — it silently skips JSON
 * API responses in the beforeResponse hook.
 *
 * Binary responses (images, fonts, etc.) are left untouched — compressing
 * them via JSON.stringify corrupts the payload.
 *
 * @see https://github.com/CodeDredd/h3-compression/issues/8
 * @see https://github.com/ConservationMetrics/gc-explorer/pull/355#issuecomment-2700637498
 * @see https://nitro.build/guide/plugins
 */
export default defineNitroPlugin((nitro) => {
  nitro.hooks.hook("beforeResponse", async (event, response) => {
    const path = event.path || "";
    if (path.startsWith("/_nuxt") || path.startsWith("/__nuxt")) return;
    if (!response.body) return;

    const acceptEncoding = getRequestHeader(event, "accept-encoding") || "";
    if (!acceptEncoding.includes("br") && !acceptEncoding.includes("gzip"))
      return;

    // Only compress text strings and JSON objects.
    // Skip Buffer/Uint8Array (i.e. images, static files from public/) — Nitro's static
    // handler may not honor body mutations, causing content-encoding mismatch.
    let body: Buffer;
    if (typeof response.body === "string") {
      body = Buffer.from(response.body);
    } else if (
      response.body instanceof Uint8Array ||
      Buffer.isBuffer(response.body)
    ) {
      return;
    } else {
      body = Buffer.from(JSON.stringify(response.body));
    }

    if (acceptEncoding.includes("br")) {
      response.body = await brotliCompressAsync(body, {
        params: {
          [constants.BROTLI_PARAM_QUALITY]: BROTLI_QUALITY,
          [constants.BROTLI_PARAM_SIZE_HINT]: body.length,
        },
      });
      setResponseHeader(event, "content-encoding", "br");
      setResponseHeader(event, "vary", "Accept-Encoding");
      removeResponseHeader(event, "content-length");
    } else if (acceptEncoding.includes("gzip")) {
      response.body = await gzipAsync(body);
      setResponseHeader(event, "content-encoding", "gzip");
      setResponseHeader(event, "vary", "Accept-Encoding");
      removeResponseHeader(event, "content-length");
    }
  });
});
