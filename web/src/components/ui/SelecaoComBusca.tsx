"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

export type Opcao = { valor: number; rotulo: string; detalhe?: string };

type Props = {
  label: string;
  rotuloTodos: string;
  opcoes: Opcao[];
  valor?: number;
  erro?: string;
  aoMudar: (valor: number | undefined) => void;
};

// Ignora maiúsculas e acentos; números também são comparados sem a pontuação (CNPJ).
const simplificar = (texto: string) => texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

function combina({ rotulo, detalhe = "" }: Opcao, busca: string) {
  const termo = simplificar(busca.trim());
  const semPontuacao = termo.replace(/[./-]/g, "");
  return (
    simplificar(rotulo).includes(termo) ||
    (semPontuacao !== "" && simplificar(detalhe).replace(/[./-]/g, "").includes(semPontuacao))
  );
}

export function SelecaoComBusca({ label, rotuloTodos, opcoes, valor, erro, aoMudar }: Props) {
  const id = useId();
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState("");
  const [ativo, setAtivo] = useState(0);
  const botao = useRef<HTMLButtonElement>(null);
  const lista = useRef<HTMLUListElement>(null);

  const filtradas = opcoes.filter((opcao) => combina(opcao, busca));
  // "Todos" só aparece sem busca: com texto digitado, o que se quer é um cliente.
  const itens: (Opcao | null)[] = busca ? filtradas : [null, ...filtradas];
  const selecionada = opcoes.find((opcao) => opcao.valor === valor);

  useEffect(() => {
    if (aberto) lista.current?.children[ativo]?.scrollIntoView({ block: "nearest" });
  }, [aberto, ativo]);

  function abrir() {
    setBusca("");
    setAtivo(Math.max(0, opcoes.findIndex((opcao) => opcao.valor === valor) + 1));
    setAberto(true);
  }

  function fechar() {
    setAberto(false);
    botao.current?.focus();
  }

  function escolher(opcao: Opcao | null) {
    aoMudar(opcao?.valor);
    fechar();
  }

  function teclar(e: KeyboardEvent) {
    if (e.key === "ArrowDown") setAtivo((i) => Math.min(i + 1, itens.length - 1));
    else if (e.key === "ArrowUp") setAtivo((i) => Math.max(i - 1, 0));
    else if (e.key === "Enter" && ativo < itens.length) escolher(itens[ativo]);
    else if (e.key === "Escape") fechar();
    else return;
    e.preventDefault();
  }

  return (
    <div
      className="relative flex min-w-0 flex-col gap-1"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setAberto(false);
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
        onClick={() => (aberto ? setAberto(false) : abrir())}
        className={`flex h-10 w-full items-center justify-between gap-2 rounded-lg border bg-cartao px-3 text-left text-sm text-texto focus-visible:outline-2 focus-visible:outline-link ${erro ? "border-perigo" : "border-borda"}`}
      >
        <span className="truncate">{selecionada?.rotulo ?? rotuloTodos}</span>
        <svg aria-hidden viewBox="0 0 20 20" className="size-4 shrink-0 text-texto-secundario" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="m5 7.5 5 5 5-5" />
        </svg>
      </button>
      {erro && <p className="text-sm text-perigo">{erro}</p>}

      {aberto && (
        <div className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-lg border border-borda bg-cartao shadow-md">
          <div className="border-b border-borda p-2">
            <input
              autoFocus
              role="combobox"
              aria-label={`Buscar em ${label}`}
              aria-expanded
              aria-controls={`${id}-lista`}
              aria-activedescendant={ativo < itens.length ? `${id}-${ativo}` : undefined}
              autoComplete="off"
              placeholder="Buscar por nome ou CNPJ"
              value={busca}
              onChange={(e) => {
                setBusca(e.target.value);
                setAtivo(0);
              }}
              onKeyDown={teclar}
              className="h-9 w-full rounded-lg border border-borda bg-cartao px-3 text-sm focus-visible:outline-2 focus-visible:outline-link"
            />
          </div>
          {/* mousedown cancelado: o foco fica na busca e a lista não fecha antes do clique. */}
          <ul ref={lista} id={`${id}-lista`} role="listbox" aria-label={label} tabIndex={-1} onMouseDown={(e) => e.preventDefault()} className="max-h-64 overflow-y-auto py-1">
            {itens.map((opcao, i) => (
              <li
                key={opcao?.valor ?? "todos"}
                id={`${id}-${i}`}
                role="option"
                aria-selected={opcao?.valor === valor}
                onClick={() => escolher(opcao)}
                onMouseMove={() => setAtivo(i)}
                className={`cursor-pointer px-3 py-1.5 text-sm ${i === ativo ? "bg-fundo" : ""} ${opcao?.valor === valor ? "font-semibold text-primaria" : "text-texto"}`}
              >
                <span className="block truncate">{opcao?.rotulo ?? rotuloTodos}</span>
                {opcao?.detalhe && <span className="block text-xs font-normal tabular-nums text-texto-secundario">{opcao.detalhe}</span>}
              </li>
            ))}
          </ul>
          {filtradas.length === 0 && (
            <p role="status" className="px-3 pb-3 text-sm text-texto-secundario">Nenhum cliente encontrado.</p>
          )}
        </div>
      )}
    </div>
  );
}
