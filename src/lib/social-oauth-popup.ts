import type { RedeOAuth } from "./social-oauth";

export function aguardarAutorizacaoSocial(popup: Window, rede: RedeOAuth, estado: string) {
  return new Promise<string>((resolve, reject) => {
    const limpar = () => {
      window.removeEventListener("message", receber);
      window.clearInterval(intervalo);
      window.clearTimeout(limite);
    };
    const receber = (event: MessageEvent) => {
      if (
        event.source !== popup ||
        event.origin !== window.location.origin ||
        event.data?.type !== "tarefa-play-social" ||
        event.data?.rede !== rede ||
        event.data?.estado !== estado
      )
        return;
      limpar();
      if (!event.data.sucesso || typeof event.data.codigo !== "string") {
        reject(new Error("A autorização não foi concluída."));
        return;
      }
      resolve(event.data.codigo);
    };
    const intervalo = window.setInterval(() => {
      if (popup.closed) {
        limpar();
        reject(new Error("A janela foi fechada antes de concluir a autorização."));
      }
    }, 700);
    const limite = window.setTimeout(() => {
      limpar();
      popup.close();
      reject(new Error("O prazo de autorização terminou. Tente novamente."));
    }, 600000);
    window.addEventListener("message", receber);
  });
}
