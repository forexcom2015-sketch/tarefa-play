import { z } from "zod";

export const redeOAuth = z.enum(["instagram", "facebook", "youtube"]);
export type RedeOAuth = z.infer<typeof redeOAuth>;
export const redesOAuth: RedeOAuth[] = ["instagram", "facebook", "youtube"];
export const nomesOAuth: Record<RedeOAuth, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  youtube: "YouTube",
};
export const escoposOAuth: Record<RedeOAuth, string[]> = {
  instagram: ["instagram_business_basic"],
  facebook: ["public_profile", "user_posts"],
  youtube: ["https://www.googleapis.com/auth/youtube.readonly"],
};
export const origemOAuth = z.enum([
  "https://hush-market-signal.lovable.app",
  "https://id-preview--556bdc8d-d153-4d2a-bfed-88084937f341.lovable.app",
  "http://localhost:8080",
]);
export function callbackOAuth(origem: string, rede: RedeOAuth) {
  return `${origemOAuth.parse(origem)}/api/public/social/${rede}/retorno`;
}
export type PublicacaoSocial = { id: string; texto: string; link: string; data: string | null };
export type ConexaoSocial = {
  rede: RedeOAuth;
  configurada: boolean;
  conectada: boolean;
  nome: string | null;
  expiraEm: string | null;
};

export function autorizacaoValida(
  registro: { usuario_id: string; rede: string; expira_em: string },
  usuario: string,
  rede: RedeOAuth,
  agora: number,
) {
  return (
    registro.usuario_id === usuario &&
    registro.rede === rede &&
    Date.parse(registro.expira_em) > agora
  );
}
