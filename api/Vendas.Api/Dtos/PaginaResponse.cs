namespace Vendas.Api.Dtos;

// Formato das listas de clientes, produtos e pedidos. Com o total, o front calcula quantas páginas existem.
public record PaginaResponse<T>(IReadOnlyList<T> Itens, int Total, int Page, int PageSize);
