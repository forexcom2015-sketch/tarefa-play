import { createFileRoute } from "@tanstack/react-router";
import { redeOAuth } from "@/lib/social-oauth";

export const Route = createFileRoute("/api/public/social/$rede/retorno")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const rede = redeOAuth.safeParse(params.rede);
        if (!rede.success) return new Response("Rede inválida", { status: 400 });
        const url = new URL(request.url);
        const codigo = url.searchParams.get("code");
        const estado = url.searchParams.get("state");
        const sucesso = Boolean(
          codigo &&
          codigo.length <= 4096 &&
          estado &&
          estado.length >= 32 &&
          estado.length <= 256 &&
          !url.searchParams.has("error"),
        );
        // This endpoint does not exchange codes, expose account data, or write anything.
        // The authenticated opener consumes the server-owned, single-use state.
        const result = JSON.stringify({
          type: "tarefa-play-social",
          rede: rede.data,
          codigo: sucesso ? codigo : null,
          estado: estado?.slice(0, 256) ?? null,
          sucesso,
        }).replace(/</g, "\\u003c");
        const nonce = crypto.randomUUID();
        const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="referrer" content="no-referrer"><title>Autorização da conta — Tarefa-Play</title></head><body><p>${sucesso ? "Autorização recebida. Volte ao Tarefa-Play para concluir a conexão." : "Autorização não concluída. Volte ao Tarefa-Play e tente novamente."}</p><script nonce="${nonce}">const resultado=${result};if(window.opener){window.opener.postMessage(resultado,window.location.origin);window.close();}history.replaceState(null,"",window.location.pathname);</script></body></html>`;
        return new Response(html, {
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-store",
            "Referrer-Policy": "no-referrer",
            "Content-Security-Policy": `default-src 'none'; script-src 'nonce-${nonce}'; base-uri 'none'; frame-ancestors 'none'`,
            "X-Content-Type-Options": "nosniff",
          },
        });
      },
    },
  },
});
