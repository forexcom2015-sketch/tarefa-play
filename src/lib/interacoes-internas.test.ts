import { describe, expect, it } from "vitest";
import { adicionarComentario, houveInteracao, novasInteracoes, removerComentario } from "./interacoes-internas";

describe("Interações privadas da avaliação", () => {
  it("armazena o comentário e as marcações sem duplicar amigos", () => {
    const resultado = adicionarComentario(novasInteracoes(), "Gostei! @ana @bruno @ana", "c1");
    expect(resultado.comentarios).toEqual([{ id: "c1", texto: "Gostei! @ana @bruno @ana", curtido: false }]);
    expect(resultado.amigos_marcados).toEqual(["ana", "bruno"]);
    expect(resultado.comentar).toBe(true);
  });
  it("não registra comentários vazios", () => {
    expect(adicionarComentario(novasInteracoes(), "   ", "c1").comentarios).toEqual([]);
  });
  it("remove o comentário e suas marcações da avaliação", () => {
    const estado = adicionarComentario(novasInteracoes(), "@ana confira", "c1");
    const resultado = removerComentario(estado, "c1");
    expect(resultado.comentarios).toEqual([]);
    expect(resultado.amigos_marcados).toEqual([]);
    expect(resultado.comentar).toBe(false);
  });
  it("listas vazias não contam como uma interação", () => {
    expect(houveInteracao(novasInteracoes())).toBe(false);
    expect(houveInteracao(adicionarComentario(novasInteracoes(), "Minha opinião", "c1"))).toBe(true);
  });
});