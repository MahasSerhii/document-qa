export interface AudioUpload {
  mimetype: string
  language: string
  read: () => Promise<Buffer>
}
