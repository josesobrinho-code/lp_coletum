const areas = new Map([
  ["agro", "Agro ou extensão rural"],
  ["meio-ambiente", "Meio ambiente, licenciamento e arqueologia"],
  ["inspecao", "Inspeção, manutenção e segurança do trabalho"],
  ["pesquisa", "Pesquisa de opinião ou social"],
  ["obras", "Obras e infraestrutura"],
  ["setor-publico", "Prefeitura ou órgão público"],
  ["outros", "Outros"],
]);

const maxBodyLength = 4096;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const idempotencyKeyPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

function reply(status, headers = {}) {
  return Response.json({ ok: status === 200 }, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });
}

export default {
  async fetch(request, bindings) {
    const assets = bindings?.ASSETS;
    if (assets && new URL(request.url).pathname !== "/api/qualificacao") {
      return assets.fetch(request);
    }

    if (request.method !== "POST") return reply(405, { Allow: "POST" });

    const origin = request.headers.get("Origin");
    if (origin && origin !== new URL(request.url).origin) return reply(403);

    const contentType = request.headers.get("Content-Type")?.split(";")[0].trim();
    if (contentType !== "application/json") return reply(415);
    if (Number(request.headers.get("Content-Length")) > maxBodyLength) return reply(413);

    let data;
    try {
      const body = await request.text();
      if (body.length > maxBodyLength) return reply(413);
      data = JSON.parse(body);
    } catch {
      return reply(400);
    }

    const name = typeof data?.name === "string" ? data.name.trim() : "";
    const email = typeof data?.email === "string" ? data.email.trim() : "";
    const area = areas.get(data?.area);
    const idempotencyKey = request.headers.get("Idempotency-Key") ?? "";
    if (!name || name.length > 120 || !emailPattern.test(email) || email.length > 254 || !area || !idempotencyKeyPattern.test(idempotencyKey)) {
      return reply(400);
    }

    const env = assets ? bindings : process.env;
    const webhook = env.COLETUM_QUALIFICATION_WEBHOOK_URL;
    const token = env.COLETUM_QUALIFICATION_WEBHOOK_TOKEN;
    if (!webhook?.startsWith("https://") || !token) return reply(503);

    const headers = {
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
      Authorization: `Bearer ${token}`,
    };

    try {
      const result = await fetch(webhook, {
        method: "POST",
        headers,
        body: JSON.stringify({ name, email, area }),
        redirect: "manual",
        signal: AbortSignal.timeout(20000),
      });
      if (!result.ok || (await result.json()).ok !== true) return reply(502);
      return reply(200);
    } catch {
      return reply(502);
    }
  },
};
