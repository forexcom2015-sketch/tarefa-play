import type { ReactNode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EstadoInstagram } from "./EstadoInstagram";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children, ...props }: { to: string; children: ReactNode }) => <a href={to} {...props}>{children}</a>,
}));

afterEach(cleanup);

describe("Atualização do estado do Instagram", () => {
  it("consulta novamente ao solicitar atualização", () => {
    const atualizar = vi.fn();
    render(<EstadoInstagram conexao={{ rede: "instagram", configurada: false, conectada: false, nome: null, expiraEm: null }} atualizando={false} erro={false} atualizadoEm={0} atualizar={atualizar} />);
    fireEvent.click(screen.getByRole("button", { name: "Atualizar estado" }));
    expect(atualizar).toHaveBeenCalledTimes(1);
  });

  it("não inicia outra consulta enquanto a atualização está em andamento", () => {
    const atualizar = vi.fn();
    render(<EstadoInstagram conexao={undefined} atualizando erro={false} atualizadoEm={0} atualizar={atualizar} />);
    fireEvent.click(screen.getByRole("button", { name: "Atualizando..." }));
    expect(atualizar).not.toHaveBeenCalled();
  });
});