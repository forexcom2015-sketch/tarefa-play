import { describe, expect, it } from "vitest";
import { autorizacaoValida, callbackOAuth, escoposOAuth } from "./social-oauth";

describe("conexões sociais somente de consulta", () => {
  it("Instagram solicita somente consulta básica", () =>
    expect(escoposOAuth.instagram).toEqual(["instagram_business_basic"]));
  it("Facebook solicita perfil e leitura de publicações", () =>
    expect(escoposOAuth.facebook).toEqual(["public_profile", "user_posts"]));
  it("YouTube solicita somente leitura", () =>
    expect(escoposOAuth.youtube).toEqual(["https://www.googleapis.com/auth/youtube.readonly"]));
  const agora = Date.parse("2026-12-02T02:00:00Z");
  const registro = { usuario_id: "usuario-a", rede: "youtube", expira_em: "2026-12-02T02:01:00Z" };
  it("autoriza somente o titular", () =>
    expect(autorizacaoValida(registro, "usuario-b", "youtube", agora)).toBe(false));
  it("recusa troca de rede", () =>
    expect(autorizacaoValida(registro, "usuario-a", "facebook", agora)).toBe(false));
  it("recusa autorização expirada", () =>
    expect(autorizacaoValida(registro, "usuario-a", "youtube", agora + 60000)).toBe(false));
  it("aceita autorização do titular dentro do prazo", () =>
    expect(autorizacaoValida(registro, "usuario-a", "youtube", agora)).toBe(true));
  it("recusa retorno para site externo", () =>
    expect(() => callbackOAuth("https://invasor.example", "youtube")).toThrow());
});
