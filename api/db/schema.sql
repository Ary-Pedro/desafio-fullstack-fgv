SET XACT_ABORT ON;
BEGIN TRANSACTION;

CREATE TABLE Cliente (
  CodCliente   INT IDENTITY PRIMARY KEY,
  CNPJ         CHAR(14)       NOT NULL UNIQUE,
  Nome         NVARCHAR(150)  NOT NULL,
  Email        NVARCHAR(254)  NOT NULL,
  DataCadastro DATETIMEOFFSET NOT NULL DEFAULT SYSDATETIMEOFFSET()
);
CREATE TABLE Produto (
  CodProduto INT IDENTITY PRIMARY KEY,
  Nome       NVARCHAR(150) NOT NULL,
  Preco      DECIMAL(18,2) NOT NULL CHECK (Preco > 0),
  Estoque    INT           NOT NULL CHECK (Estoque >= 0)
);
CREATE TABLE Pedido (
  CodPedido  INT IDENTITY PRIMARY KEY,
  CodCliente INT            NOT NULL REFERENCES Cliente,
  DataPedido DATETIMEOFFSET NOT NULL DEFAULT SYSDATETIMEOFFSET(),
  ValorTotal DECIMAL(18,2)  NOT NULL DEFAULT 0 CHECK (ValorTotal >= 0)
);
CREATE TABLE ItensPedido (
  CodPedido     INT NOT NULL REFERENCES Pedido,
  CodProduto    INT NOT NULL REFERENCES Produto,
  Quantidade    INT           NOT NULL CHECK (Quantidade > 0),
  PrecoUnitario DECIMAL(18,2) NOT NULL CHECK (PrecoUnitario > 0),
  PRIMARY KEY (CodPedido, CodProduto)
);
CREATE INDEX IX_Pedido_Data    ON Pedido (DataPedido);
CREATE INDEX IX_Pedido_Cliente ON Pedido (CodCliente, DataPedido);
CREATE INDEX IX_Itens_Produto  ON ItensPedido (CodProduto);

COMMIT;
