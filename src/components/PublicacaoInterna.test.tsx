import { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PublicacaoInterna } from "./PublicacaoInterna";
import { novasInteracoes, type InteracoesInternas } from "@/lib/interacoes-internas";

afterEach(cleanup);
function montar() {
  let observado = novasInteracoes();
  function Tela() {
    const [estado, alterar] = useState(novasInteracoes);
    observado = estado;
    return <PublicacaoInterna imagem="/favicon.png" legenda="Produto para avaliação" oferta="Oferta privada" preco={49} categoria="Produtos" interacoes={estado} alterar={alterar} />;
  }
  render(<Tela />);
  return (): InteracoesInternas => observado;
}

describe("Controles da publicação privada", () => {
  it("publica comentário com amigos e permite curtir e excluir", () => {
    const estado = montar();
    fireEvent.click(screen.getByRole("button", { name: "Marcar amigos" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Nomes de usuário" }), { target: { value: "@ana, @bruno" } });
    fireEvent.click(screen.getByRole("button", { name: "Adicionar ao comentário" }));
    fireEvent.click(screen.getByRole("button", { name: "Publicar", exact: true }));
    expect(estado().amigos_marcados).toEqual(["ana", "bruno"]);
    fireEvent.click(screen.getByRole("button", { name: "Curtir comentário" }));
    expect(estado().comentarios[0]?.curtido).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Excluir comentário" }));
    expect(estado().comentarios).toEqual([]);
  });
  it("registra compartilhamento simulado e alterna curtir e salvar", () => {
    const estado = montar();
    fireEvent.click(screen.getByRole("button", { name: "Compartilhar", exact: true }));
    fireEvent.change(screen.getByRole("textbox", { name: "Nomes de usuário" }), { target: { value: "@ana" } });
    fireEvent.click(screen.getByRole("button", { name: "Confirmar compartilhamento" }));
    expect(estado().compartilhado_com).toEqual(["ana"]);
    expect(estado().compartilhar).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Curtir", exact: true }));
    expect(estado().curtir).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Curtir", exact: true }));
    expect(estado().curtir).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Salvar publicação" }));
    expect(estado().salvar).toBe(true);
  });
});