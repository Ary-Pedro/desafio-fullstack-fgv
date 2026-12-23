"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Paginacao } from "@/components/ui/Paginacao";
import { useBuscaPaginada } from "@/hooks/useBuscaPaginada";
import { TETO_BUSCA } from "@/lib/masks";
import type { ConsultaPaginada, Pagina } from "@/lib/types";

export type Opcao = { valor: number; rotulo: string; detalhe?: string };

type Props = {
  label: string;
  rotuloTodos: string;
  nadaEncontrado: string;
  dicaBusca: string;
  // Nome da opção escolhida. É informado por fora porque ela pode estar em outra página da lista.
  rotuloEscolhido?: string;
  valor?: number;
  erro?: string;
  // Deve ser definida fora do componente. Se for recriada a cada renderização, a consulta se repete sem parar.
  buscar: (consulta: ConsultaPaginada, signal: AbortSignal) => Promise<Pagina<Opcao>>;
  aoMudar: (valor: number | undefined, opcao?: Opcao) => void;
};

const POR_PAGINA = 8;

// Lista suspensa com busca, que carrega as opções da API em páginas.
// Um <select> comum teria de carregar todos os clientes.
export function SelecaoComBusca({ label, rotuloTodos, nadaEncontrado, dicaBusca, rotuloEscolhido, valor, erro, buscar, aoMudar }: Props) {
  const id = useId();
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState("");
  const [page, setPage] = useState(1);
  // Posição destacada na lista. Com null, o destaque fica na opção já escolhida.
  const [marcado, setMarcado] = useState<number | null>(null);
  const botao = useRef<HTMLButtonElement>(null);
  const lista = useRef<HTMLUListElement>(null);
  const consulta = useBuscaPaginada(buscar, { busca, page, pageSize: POR_PAGINA }, aberto);

  const opcoes = consulta.pagina?.itens ?? [];
  // A opção "Todos" só aparece na primeira página e sem busca, porque quem digita já procura um registro.
  const itens: (Opcao | null)[] = !busca && page === 1 ? [null, ...opcoes] : opcoes;
  const totalPaginas = Math.ceil((consulta.pagina?.total ?? 0) / POR_PAGINA);
  const ativo = marcado ?? Math.max(0, itens.findIndex((opcao) => opcao?.valor === valor));

  useEffect(() => {
    if (aberto) lista.current?.children[ativo]?.scrollIntoView({ block: "nearest" });
  }, [aberto, ativo]);

  function abrir() {
    setBusca("");
    setPage(1);
    setMarcado(null);
    // Busca de novo ao abrir, para incluir clientes cadastrados há pouco.
    consulta.recarregar();
    setAberto(true);
  }

  function fechar() {
    setAberto(false);
    botao.current?.focus();
  }

  function escolher(opcao: Opcao | null) {
    aoMudar(opcao?.valor, opcao ?? undefined);
    fechar();
  }

  function irPara(pagina: number) {
    if (pagina < 1 || pagina > totalPaginas) return;
    setPage(pagina);
    setMarcado(null);
  }

  function teclar(e: KeyboardEvent) {
    if (e.key === "ArrowDown") setMarcado(Math.max(0, Math.min(ativo + 1, itens.length - 1)));
    else if (e.key === "ArrowUp") setMarcado(Math.max(ativo - 1, 0));
    else if (e.key === "PageDown") irPara(page + 1);
    else if (e.key === "PageUp") irPara(page - 1);
    // Enter só funciona depois que a lista carrega, para não escolher uma opção da busca anterior.
    else if (e.key === "Enter" && !consulta.carregando && ativo < itens.length) escolher(itens[ativo]);
    else if (e.key !== "Enter") return;
    e.preventDefault();
  }

  return (
    <div
      className="relative flex min-w-0 flex-col gap-1"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setAberto(false);
      }}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !aberto) return;
        e.preventDefault();
        fechar();
      }}
    >
      <span id={`${id}-rotulo`} className="text-sm font-medium text-texto">{label}</span>
      <button
        ref={botao}
        id={`${id}-botao`}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={aberto}
        aria-labelledby={`${id}-rotulo ${id}-botao`}
        aria-describedby={erro ? `${id}-erro` : undefined}
        onClick={() => (aberto ? setAberto(false) : abrir())}
        className={`flex h-10 w-full items-center justify-between gap-2 rounded-lg border bg-cartao px-3 text-left text-sm text-texto focus-visible:outline-2 focus-visible:outline-link ${erro ? "border-perigo" : "border-borda"}`}
      >
        <span className="truncate">{valor === undefined ? rotuloTodos : (rotuloEscolhido ?? (erro ? "Não identificado" : "Carregando…"))}</span>
        <svg aria-hidden viewBox="0 0 20 20" className="size-4 shrink-0 text-texto-secundario" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="m5 7.5 5 5 5-5" />
        </svg>
      </button>
      {erro && <p id={`${id}-erro`} className="text-sm text-perigo">{erro}</p>}

      {aberto && (
        <div className="absolute inset-x-0 top-full z-20 mt-1 min-w-72 overflow-hidden rounded-lg border border-borda bg-cartao shadow-md">
          <div className="border-b border-borda p-2">
            <input
              autoFocus
              role="combobox"
              aria-label={`Buscar em ${label}`}
              aria-expanded
              aria-controls={`${id}-lista`}
              aria-activedescendant={ativo < itens.length ? `${id}-${ativo}` : undefined}
              autoComplete="off"
              maxLength={TETO_BUSCA}
              placeholder={dicaBusca}
              value={busca}
              onChange={(e) => {
                setBusca(e.target.value);
                setPage(1);
                setMarcado(0);
              }}
              onKeyDown={teclar}
              className="h-9 w-full rounded-lg border border-borda bg-cartao px-3 text-sm focus-visible:outline-2 focus-visible:outline-link"
            />
          </div>
          {/* Clicar na lista não tira o foco da busca. Sem isso, a lista fecharia antes de o clique valer. */}
          <ul ref={lista} id={`${id}-lista`} role="listbox" aria-label={label} aria-busy={consulta.carregando || undefined} tabIndex={-1} onMouseDown={(e) => e.preventDefault()} className="max-h-[min(16rem,30vh)] overflow-y-auto py-1">
            {itens.map((opcao, i) => (
              <li
                key={opcao?.valor ?? "todos"}
                id={`${id}-${i}`}
                role="option"
                aria-selected={opcao?.valor === valor}
                onClick={() => escolher(opcao)}
                onMouseMove={() => setMarcado(i)}
                className={`cursor-pointer px-3 py-1.5 text-sm ${i === ativo ? "bg-fundo" : ""} ${opcao?.valor === valor ? "font-semibold text-primaria" : "text-texto"}`}
              >
                <span className="block truncate">{opcao?.rotulo ?? rotuloTodos}</span>
                {opcao?.detalhe && <span className="block text-xs font-normal tabular-nums text-texto-secundario">{opcao.detalhe}</span>}
              </li>
            ))}
          </ul>
          {consulta.erro ? (
            <p role="alert" className="px-3 pb-3 text-sm text-perigo">{consulta.erro}</p>
          ) : (
            !consulta.carregando && opcoes.length === 0 && (
              <p role="status" className="px-3 pb-3 text-sm text-texto-secundario">{nadaEncontrado}</p>
            )
          )}
          {consulta.pagina && totalPaginas > 1 && (
            <Paginacao
              pagina={consulta.pagina}
              singular="registro"
              plural="registros"
              rotulo={`Páginas de ${label}`}
              aoMudar={irPara}
              manterFoco
              className="border-t border-borda p-2 text-xs"
            />
          )}
        </div>
      )}
    </div>
  );
}
