-- Se um comando falhar, desfaz tudo, para o banco não ficar com metade das tabelas.
SET XACT_ABORT ON;
BEGIN TRANSACTION;

-- Pode rodar várias vezes: cada tabela e índice só é criado se ainda não existir, e nenhum dado é apagado.
IF OBJECT_ID(N'dbo.Cliente', N'U') IS NULL
CREATE TABLE Cliente (
  CodCliente   INT IDENTITY PRIMARY KEY,
  CNPJ         CHAR(14)       NOT NULL UNIQUE,
  Nome         NVARCHAR(150)  NOT NULL,
  Email        NVARCHAR(254)  NOT NULL,
  DataCadastro DATETIMEOFFSET NOT NULL DEFAULT SYSDATETIMEOFFSET()
);
-- Os CHECK repetem regras da API, para o banco também recusar valor inválido.
IF OBJECT_ID(N'dbo.Produto', N'U') IS NULL
CREATE TABLE Produto (
  CodProduto INT IDENTITY PRIMARY KEY,
  Nome       NVARCHAR(150) NOT NULL,
  Preco      DECIMAL(18,2) NOT NULL CHECK (Preco > 0),
  Estoque    INT           NOT NULL CHECK (Estoque >= 0)
);
-- ValorTotal fica guardado para a lista de pedidos não precisar somar os itens. A API o recalcula a cada mudança.
IF OBJECT_ID(N'dbo.Pedido', N'U') IS NULL
CREATE TABLE Pedido (
  CodPedido  INT IDENTITY PRIMARY KEY,
  CodCliente INT            NOT NULL REFERENCES Cliente,
  DataPedido DATETIMEOFFSET NOT NULL DEFAULT SYSDATETIMEOFFSET(),
  ValorTotal DECIMAL(18,2)  NOT NULL DEFAULT 0 CHECK (ValorTotal >= 0)
);
-- A chave com pedido e produto impede o mesmo produto duas vezes no pedido.
IF OBJECT_ID(N'dbo.ItensPedido', N'U') IS NULL
CREATE TABLE ItensPedido (
  CodPedido     INT NOT NULL REFERENCES Pedido,
  CodProduto    INT NOT NULL REFERENCES Produto,
  Quantidade    INT           NOT NULL CHECK (Quantidade > 0),
  PrecoUnitario DECIMAL(18,2) NOT NULL CHECK (PrecoUnitario > 0),
  PRIMARY KEY (CodPedido, CodProduto)
);
-- Resumo de vendas, gerado a partir dos pedidos. Pode ser gerado de novo a qualquer momento.
IF OBJECT_ID(N'dbo.RelVendaDiaria', N'U') IS NULL
CREATE TABLE RelVendaDiaria (
  Data       DATE          NOT NULL,
  CodProduto INT           NOT NULL REFERENCES Produto,
  Quantidade INT           NOT NULL CHECK (Quantidade > 0),
  Valor      DECIMAL(18,2) NOT NULL CHECK (Valor > 0),
  PRIMARY KEY (Data, CodProduto)
);
-- Os dois primeiros índices aceleram os filtros da lista de pedidos, por período e por cliente.
-- O último ajuda a encontrar os itens de um produto.
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Pedido_Data' AND object_id = OBJECT_ID(N'dbo.Pedido'))
CREATE INDEX IX_Pedido_Data    ON Pedido (DataPedido);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Pedido_Cliente' AND object_id = OBJECT_ID(N'dbo.Pedido'))
CREATE INDEX IX_Pedido_Cliente ON Pedido (CodCliente, DataPedido);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Itens_Produto' AND object_id = OBJECT_ID(N'dbo.ItensPedido'))
CREATE INDEX IX_Itens_Produto  ON ItensPedido (CodProduto);

COMMIT;
