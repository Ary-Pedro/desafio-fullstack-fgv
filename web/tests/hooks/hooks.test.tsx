import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useCarregar } from "@/hooks/useCarregar";
import { usePedidos } from "@/hooks/usePedidos";
import { adiado, mockFetch, paginaDe, problema, resposta, resumoPedido } from "../apoio";

describe("useCarregar", () => {
  it("começa carregando e entrega os dados quando a busca termina", async () => {
    const buscar = async () => [1, 2];
    const { result } = renderHook(() => useCarregar(buscar));
    expect(result.current.carregando).toBe(true);
    await waitFor(() => expect(result.current.carregando).toBe(false));
    expect(result.current.dados).toEqual([1, 2]);
    expect(result.current.erro).toBeNull();
  });

  it("mostra a mensagem do erro quando a busca falha", async () => {
    const buscar = async () => {
      throw new Error("Falha ao carregar.");
    };
    const { result } = renderHook(() => useCarregar(buscar));
    await waitFor(() => expect(result.current.erro).toBe("Falha ao carregar."));
    expect(result.current.carregando).toBe(false);
    expect(result.current.dados).toBeNull();
  });

  it("recarregar faz uma nova busca", async () => {
    const buscar = vi.fn(async () => "ok");
    const { result } = renderHook(() => useCarregar(buscar));
    await waitFor(() => expect(result.current.carregando).toBe(false));
    act(() => result.current.recarregar());
    await waitFor(() => expect(buscar).toHaveBeenCalledTimes(2));
  });

  it("ao sair da tela cancela a busca em andamento", async () => {
    const sinais: AbortSignal[] = [];
    const { unmount } = renderHook(() =>
      useCarregar((signal) => {
        sinais.push(signal);
        return new Promise(() => {});
      }),
    );
    unmount();
    expect(sinais[0].aborted).toBe(true);
  });
});

describe("Consultar pedidos: usePedidos", () => {
  it("busca com o filtro e a página e devolve a página", async () => {
    const fetchFalso = mockFetch(() => resposta(paginaDe([resumoPedido])));
    const { result } = renderHook(() => usePedidos({ dataInicio: "2026-05-01", page: 1 }));
    await waitFor(() => expect(result.current.pagina?.itens).toEqual([resumoPedido]));
    expect(String(fetchFalso.mock.calls[0][0])).toContain("dataInicio=2026-05-01");
    expect(String(fetchFalso.mock.calls[0][0])).toContain("page=1");
  });

  it("período invertido (pausado) não busca e não fica carregando", () => {
    const fetchFalso = mockFetch(() => resposta(paginaDe([])));
    const { result } = renderHook(() => usePedidos({ dataInicio: "2026-05-10", dataFim: "2026-05-01", page: 1 }, true));
    expect(fetchFalso).not.toHaveBeenCalled();
    expect(result.current.carregando).toBe(false);
    expect(result.current.pagina).toBeNull();
  });

  it("erro da API aparece e não traz página", async () => {
    mockFetch(() => problema(500, "Falha ao listar."));
    const { result } = renderHook(() => usePedidos({ page: 1 }));
    await waitFor(() => expect(result.current.erro).toBe("Falha ao listar."));
    expect(result.current.carregando).toBe(false);
    expect(result.current.pagina).toBeNull();
  });

  it("ao trocar de página mantém a anterior e fica carregando até a resposta nova", async () => {
    const segunda = adiado();
    mockFetch((url) => (url.includes("page=2") ? segunda.promessa : resposta(paginaDe([resumoPedido], 21))));
    const { result, rerender } = renderHook(({ page }: { page: number }) => usePedidos({ page }), {
      initialProps: { page: 1 },
    });
    await waitFor(() => expect(result.current.pagina).not.toBeNull());

    rerender({ page: 2 });
    expect(result.current.carregando).toBe(true);
    expect(result.current.pagina?.page).toBe(1);

    await act(async () => segunda.resolver(resposta(paginaDe([resumoPedido], 21, 2))));
    await waitFor(() => expect(result.current.pagina?.page).toBe(2));
  });
});
