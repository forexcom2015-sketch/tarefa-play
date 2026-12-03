import { describe, expect, it, vi } from "vitest";
import { webcrypto } from "node:crypto";

vi.mock("@tanstack/react-start", () => ({ createServerOnlyFn: <T>(fn: T) => fn }));
import { cifrarSocial, decifrarSocial } from "./social-oauth-crypto.server";
import { configSocial } from "./social-oauth-storage.server";

describe("credenciais sociais protegidas", () => {
  vi.stubGlobal("crypto", webcrypto);
  const segredo = "a".repeat(64);
  it("armazena credencial cifrada e recupera somente no contexto do titular", async () => {
    const cifra = await cifrarSocial(
      "credencial-ficticia-de-teste",
      segredo,
      "usuario-a:youtube:token",
    );
    expect(cifra).not.toContain("credencial-ficticia-de-teste");
    expect(await decifrarSocial(cifra, segredo, "usuario-a:youtube:token")).toBe(
      "credencial-ficticia-de-teste",
    );
    await expect(decifrarSocial(cifra, segredo, "usuario-b:youtube:token")).rejects.toThrow();
  });
  it("não permite usar credencial de outra rede", async () => {
    const cifra = await cifrarSocial("teste", segredo, "usuario-a:instagram:token");
    await expect(decifrarSocial(cifra, segredo, "usuario-a:facebook:token")).rejects.toThrow();
  });
  it("mantém redes desativadas sem credenciais", () => {
    expect(configSocial("instagram", {})).toBeNull();
    expect(configSocial("facebook", {})).toBeNull();
    expect(configSocial("youtube", {})).toBeNull();
  });
  it("Facebook permanece desativado até confirmação da aprovação de consulta", () => {
    const config = {
      FACEBOOK_OAUTH_CLIENT_ID: "teste",
      FACEBOOK_OAUTH_CLIENT_SECRET: "teste",
      SOCIAL_OAUTH_ENCRYPTION_SECRET: segredo,
      META_GRAPH_API_VERSION: "v24.0",
    };
    expect(configSocial("facebook", config)).toBeNull();
    expect(
      configSocial("facebook", { ...config, FACEBOOK_USER_POSTS_APPROVED: "true" }),
    ).not.toBeNull();
  });
});
