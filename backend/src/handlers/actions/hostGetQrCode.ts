import { ApiGatewayManagementApiClient } from "@aws-sdk/client-apigatewaymanagementapi";
import type { HostGetQrCode } from "@quiz/shared";
import { sendToConnection } from "../../lib/broadcast.js";
import { QR_LOGO_BASE64 } from "../../lib/qrLogoBase64.js";
import { requireHttpUrl } from "../../lib/validate.js";

const QRSHORT_ENDPOINT = "https://qr.zzzzico.click/shorten";

interface QrShortResponse {
  short_url: string;
  qr_base64: string;
}

export async function hostGetQrCode(
  apiEndpoint: string,
  connectionId: string,
  message: HostGetQrCode
): Promise<void> {
  try {
    const url = requireHttpUrl(message.url, 500, "url");
    const logo = new Blob([Buffer.from(QR_LOGO_BASE64, "base64")], { type: "image/png" });
    const form = new FormData();
    form.append("url", url);
    form.append("logo", logo, "logo.png");

    const response = await fetch(QRSHORT_ENDPOINT, {
      method: "POST",
      body: form,
    });
    if (!response.ok) {
      throw new Error(`qrshort responded with ${response.status}`);
    }
    const data = (await response.json()) as QrShortResponse;
    const client = new ApiGatewayManagementApiClient({ endpoint: apiEndpoint });
    await sendToConnection(client, connectionId, {
      type: "qrCode",
      shortUrl: data.short_url,
      qrBase64: data.qr_base64,
    });
  } catch (error) {
    // Non-critical: the host UI falls back to a locally generated QR code
    // pointing at the full URL if this fails, so we swallow the error here
    // instead of surfacing a scary "internal error" toast to the host.
    console.error("hostGetQrCode failed", error);
  }
}
