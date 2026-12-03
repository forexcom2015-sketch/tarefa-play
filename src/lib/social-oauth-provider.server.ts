import { createServerOnlyFn } from "@tanstack/react-start";
import { z } from "zod";
import { callbackOAuth, escoposOAuth, type RedeOAuth, type PublicacaoSocial } from "./social-oauth";

export type ConfigSocial = {
  clientId: string;
  clientSecret: string;
  version: string;
  encryption: string;
};
const tokenSchema = z.object({
  access_token: z.string().min(1),
  expires_in: z.number().positive().optional(),
});
const perfilSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  name: z.string().optional(),
  username: z.string().optional(),
});
const listaSchema = z.object({
  data: z.array(
    z.object({
      id: z.string(),
      caption: z.string().optional(),
      message: z.string().optional(),
      permalink: z.string().optional(),
      permalink_url: z.string().optional(),
      timestamp: z.string().optional(),
      created_time: z.string().optional(),
    }),
  ),
});
const canaisSchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      snippet: z.object({ title: z.string() }),
      contentDetails: z.object({ relatedPlaylists: z.object({ uploads: z.string() }) }),
    }),
  ),
});
const videosSchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      snippet: z.object({
        title: z.string(),
        publishedAt: z.string(),
        resourceId: z.object({ videoId: z.string() }),
      }),
    }),
  ),
});

// Never include request URLs or response bodies in errors: providers may echo tokens/codes.
const consultar = createServerOnlyFn(async (url: string, init?: RequestInit): Promise<unknown> => {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(20000) });
  if (!res.ok)
    throw new Error(
      res.status === 401
        ? "A autorização expirou. Conecte a conta novamente."
        : `A rede não autorizou a consulta (código ${res.status}). Confira as permissões da conta.`,
    );
  return res.json();
});

export const urlAutorizarSocial = createServerOnlyFn(
  (rede: RedeOAuth, config: ConfigSocial, origem: string, estado: string) => {
    const endpoint =
      rede === "youtube"
        ? "https://accounts.google.com/o/oauth2/v2/auth"
        : rede === "instagram"
          ? "https://www.instagram.com/oauth/authorize"
          : `https://www.facebook.com/${config.version}/dialog/oauth`;
    const url = new URL(endpoint);
    url.search = new URLSearchParams({
      client_id: config.clientId,
      redirect_uri: callbackOAuth(origem, rede),
      response_type: "code",
      scope: escoposOAuth[rede].join(rede === "youtube" ? " " : ","),
      state: estado,
    }).toString();
    if (rede === "youtube") {
      url.searchParams.set("access_type", "online");
      url.searchParams.set("prompt", "consent select_account");
    }
    return url.toString();
  },
);

export const trocarCodigoSocial = createServerOnlyFn(
  async (rede: RedeOAuth, config: ConfigSocial, origem: string, codigo: string) => {
    const body = new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: callbackOAuth(origem, rede),
      code: codigo,
      grant_type: "authorization_code",
    });
    const endpoint =
      rede === "youtube"
        ? "https://oauth2.googleapis.com/token"
        : rede === "instagram"
          ? "https://api.instagram.com/oauth/access_token"
          : `https://graph.facebook.com/${config.version}/oauth/access_token`;
    const raw = await consultar(endpoint, { method: "POST", body });
    const parsedToken = tokenSchema.safeParse(raw);
    if (!parsedToken.success)
      throw new Error("A rede retornou uma autorização inválida. Tente novamente.");
    const token = parsedToken.data;
    const perfil = await perfilSocial(rede, config, token.access_token);
    return {
      token: token.access_token,
      expires: Date.now() + (token.expires_in ?? 3600) * 1000,
      ...perfil,
    };
  },
);

const perfilSocial = createServerOnlyFn(
  async (rede: RedeOAuth, config: ConfigSocial, token: string) => {
    const headers = { Authorization: `Bearer ${token}` };
    if (rede === "youtube") {
      const canais = canaisSchema.parse(
        await consultar(
          "https://www.googleapis.com/youtube/v3/channels?part=snippet,contentDetails&mine=true",
          { headers },
        ),
      );
      const canal = canais.items[0];
      if (!canal) throw new Error("Esta conta Google não possui um canal do YouTube disponível.");
      return { contaId: canal.id, contaNome: canal.snippet.title };
    }
    const host = rede === "instagram" ? "graph.instagram.com" : "graph.facebook.com";
    const fields = rede === "instagram" ? "id,username" : "id,name";
    const perfil = perfilSchema.parse(
      await consultar(`https://${host}/${config.version}/me?fields=${fields}`, { headers }),
    );
    return { contaId: perfil.id, contaNome: perfil.username ?? perfil.name ?? perfil.id };
  },
);

export const publicacoesSocial = createServerOnlyFn(
  async (rede: RedeOAuth, config: ConfigSocial, token: string): Promise<PublicacaoSocial[]> => {
    const headers = { Authorization: `Bearer ${token}` };
    if (rede === "youtube") {
      const canais = canaisSchema.parse(
        await consultar(
          "https://www.googleapis.com/youtube/v3/channels?part=snippet,contentDetails&mine=true",
          { headers },
        ),
      );
      const canal = canais.items[0];
      if (!canal) throw new Error("Canal do YouTube não encontrado.");
      const url = new URL("https://www.googleapis.com/youtube/v3/playlistItems");
      url.search = new URLSearchParams({
        part: "snippet",
        playlistId: canal.contentDetails.relatedPlaylists.uploads,
        maxResults: "12",
      }).toString();
      const videos = videosSchema.parse(await consultar(url.toString(), { headers }));
      return videos.items.map((v) => ({
        id: v.id,
        texto: v.snippet.title,
        link: `https://www.youtube.com/watch?v=${encodeURIComponent(v.snippet.resourceId.videoId)}`,
        data: v.snippet.publishedAt,
      }));
    }
    const host = rede === "instagram" ? "graph.instagram.com" : "graph.facebook.com";
    const edge = rede === "instagram" ? "media" : "posts";
    const fields =
      rede === "instagram"
        ? "id,caption,permalink,timestamp"
        : "id,message,permalink_url,created_time";
    const lista = listaSchema.parse(
      await consultar(`https://${host}/${config.version}/me/${edge}?fields=${fields}&limit=12`, {
        headers,
      }),
    );
    return lista.data.map((p) => ({
      id: p.id,
      texto: p.caption ?? p.message ?? "Publicação sem texto",
      link: p.permalink ?? p.permalink_url ?? "",
      data: p.timestamp ?? p.created_time ?? null,
    }));
  },
);

export const revogarSocial = createServerOnlyFn(
  async (rede: RedeOAuth, config: ConfigSocial, token: string) => {
    if (rede === "youtube") {
      const res = await fetch("https://oauth2.googleapis.com/revoke", {
        method: "POST",
        body: new URLSearchParams({ token }),
        signal: AbortSignal.timeout(20000),
      });
      if (!res.ok && res.status !== 400)
        throw new Error("Não foi possível revogar o acesso no Google. Tente novamente.");
      return;
    }
    const host = rede === "instagram" ? "graph.instagram.com" : "graph.facebook.com";
    const res = await fetch(`https://${host}/${config.version}/me/permissions`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok && res.status !== 401)
      throw new Error("Não foi possível revogar o acesso na Meta. Tente novamente.");
  },
);
