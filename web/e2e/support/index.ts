import dados from "../fixtures/dados.json";

export * from "./api";
export * from "./banco";
export * from "./formato";
export * from "./recusas";
export * from "./telas";

export const CNPJ_JOAO = dados.clienteJoao.cnpj;
export const NOME_JOAO = dados.clienteJoao.nome;
export const EMAIL_JOAO = dados.clienteJoao.email;
export const CNPJ_NAO_CADASTRADO = dados.cnpjNaoCadastrado;
