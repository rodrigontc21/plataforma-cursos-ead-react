export interface Aula {
  id: string
  titulo: string
  descricao: string
  idModulo: string
  urlConteudo: string
  duracao: number
  tipo: 'Video' | 'Texto' | 'Quiz'
  ordem: number
}
