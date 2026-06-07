export interface Certificado {
  id: string
  idUsuario: string
  idCurso: string | null
  idTrilha: string | null
  codigoVerificacao: string
  dataEmissao: string
}
