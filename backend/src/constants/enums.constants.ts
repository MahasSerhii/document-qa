export enum RetrievalSource {
  Vector = 'vector',
  Keyword = 'keyword',
}

export enum SupportedMimeType {
  Pdf = 'application/pdf',
  Png = 'image/png',
  Jpeg = 'image/jpeg',
  Webp = 'image/webp',
  Docx = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  Xls = 'application/vnd.ms-excel',
  Xlsx = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  Markdown = 'text/markdown',
  Text = 'text/plain',
}

export enum ChatRole {
  User = 'user',
  Assistant = 'assistant',
}
