// Formatos dos dados trocados com a API. Seguem os DTOs de api/Vendas.Api/Dtos.
export type Cliente = { codCliente: number; cnpj: string; nome: string; email: string; dataCadastro: string };
export type Produto = { codProduto: number; nome: string; preco: number; estoque: number };
export type PedidoResumo = { codPedido: number; nomeCliente: string; cnpj: string; dataPedido: string; valorTotal: number };
export type Item = { codProduto: number; nomeProduto: string; quantidade: number; precoUnitario: number; subtotal: number; estoque: number };
export type Pedido = { codPedido: number; cliente: Cliente; dataPedido: string; valorTotal: number; itens: Item[] };
export type Pagina<T> = { itens: T[]; total: number; page: number; pageSize: number };
export type ConsultaPaginada = { busca: string; page: number; pageSize: number };
export type FiltroPedidos = { dataInicio?: string; dataFim?: string; codCliente?: number; page?: number };
