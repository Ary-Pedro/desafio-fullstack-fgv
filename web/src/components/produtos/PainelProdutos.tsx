import { Estado } from "@/components/ui/Estado";
import { Input } from "@/components/ui/Input";
import { Paginacao } from "@/components/ui/Paginacao";
import type { useProdutos } from "@/hooks/useProdutos";

type Props = { catalogo: ReturnType<typeof useProdutos>; children: React.ReactNode };

// Busca, estados e páginas em volta de qualquer lista de produtos.
export function PainelProdutos({ catalogo, children }: Props) {
  const { pagina, produtos, carregando, erro, busca, aoBuscar, aoMudarPagina } = catalogo;
  return (
    <>
      <div className="border-b border-borda px-5 py-4">
        <Input label="Buscar produto" type="search" maxLength={150} value={busca} onChange={(e) => aoBuscar(e.target.value)} />
      </div>
      <Estado
        carregando={carregando && !pagina}
        erro={erro}
        vazio={!carregando && !erro && produtos.length === 0}
        mensagemVazia={busca ? "Nenhum produto encontrado." : "Nenhum produto cadastrado."}
      />
      {produtos.length > 0 && children}
      {pagina && pagina.total > pagina.pageSize && (
        <Paginacao
          pagina={pagina}
          singular="produto"
          plural="produtos"
          rotulo="Páginas de produtos"
          aoMudar={aoMudarPagina}
          className="border-t border-borda px-5 py-3"
        />
      )}
    </>
  );
}
