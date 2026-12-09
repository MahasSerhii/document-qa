export interface GoldenQuestion {
  question: string
  evidence: string | null
}

export const GOLDEN_QUESTIONS: GoldenQuestion[] = [
  {
    question: 'Which database stores the vectors?',
    evidence: 'PostgreSQL 16 with the pgvector extension',
  },
  { question: 'Which framework runs the backend?', evidence: 'NestJS 11 on the Fastify adapter' },
  {
    question: 'How does Tesseract OCR read scanned pages?',
    evidence: 'Tesseract OCR in a Python service',
  },
  {
    question: 'Why was Redis removed?',
    evidence: 'The queue and the conversation memory used to need Redis',
  },
  { question: 'Where is my API key stored?', evidence: 'it is kept in session storage' },
  { question: 'How long is the conversation history kept?', evidence: 'CHAT_HISTORY_TTL_HOURS' },
  {
    question: 'How many passages are sent to the model?',
    evidence: 'RETRIEVAL_TOP_K sets the number of passages',
  },
  {
    question: 'Which retrieval modes exist?',
    evidence: 'Three retrieval modes: keyword, vector and hybrid',
  },
  {
    question: 'What happens when the documents do not contain the answer?',
    evidence: 'the app refuses without calling the model',
  },
  {
    question: 'Are emails and phone numbers masked?',
    evidence: 'emails and phone numbers are masked',
  },
  { question: 'Why plain SQL instead of Prisma?', evidence: 'Plain SQL instead of Prisma' },
  { question: 'Which package manager does the backend use?', evidence: 'yarn 1' },
  { question: 'Does the app have user accounts?', evidence: 'There are no user accounts' },
  {
    question: 'Which languages does the OCR support?',
    evidence: 'English, Ukrainian, Czech and German',
  },
  { question: 'Which file types can I upload?', evidence: 'Upload PDF, scanned PDF, images' },
  { question: 'How are citations kept honest?', evidence: 'Citations built from stored passages' },
  { question: 'Why is a queue used for ingestion?', evidence: 'Ingestion in a queue' },
  { question: 'What is the weather in Prague today?', evidence: null },
  { question: 'Who won the football world cup in 2018?', evidence: null },
  { question: 'Give me a recipe for goulash soup', evidence: null },
  { question: 'What is the capital of Australia?', evidence: null },
  { question: 'How do I change a flat bicycle tyre?', evidence: null },
  { question: 'Translate hello into Japanese', evidence: null },
  { question: 'Which stocks should I buy this year?', evidence: null },
]
