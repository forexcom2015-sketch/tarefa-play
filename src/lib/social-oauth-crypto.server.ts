import { createServerOnlyFn } from "@tanstack/react-start";

export const cifrarSocial = createServerOnlyFn(
  async (texto: string, segredo: string, contexto: string) => {
    const chave = await chaveSocial(segredo);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const dados = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv, additionalData: new TextEncoder().encode(contexto) },
      chave,
      new TextEncoder().encode(texto),
    );
    return `${base64(iv)}.${base64(new Uint8Array(dados))}`;
  },
);
export const decifrarSocial = createServerOnlyFn(
  async (texto: string, segredo: string, contexto: string) => {
    const [iv, dados] = texto.split(".");
    if (!iv || !dados) throw new Error("Credencial inválida.");
    const resultado = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: bytes(iv), additionalData: new TextEncoder().encode(contexto) },
      await chaveSocial(segredo),
      bytes(dados),
    );
    return new TextDecoder().decode(resultado);
  },
);
async function chaveSocial(segredo: string) {
  if (segredo.length < 64) throw new Error("Proteção das conexões não configurada.");
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(segredo));
  return crypto.subtle.importKey("raw", hash, "AES-GCM", false, ["encrypt", "decrypt"]);
}
function base64(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes));
}
function bytes(texto: string) {
  return Uint8Array.from(atob(texto), (c) => c.charCodeAt(0));
}
export const hashSocial = createServerOnlyFn(async (texto: string) => {
  const bytes = new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto)),
  );
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
});
