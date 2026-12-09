import { randomInt } from 'node:crypto'

import { Locale } from '../constants/api.enums'

import { SmallTalkKind } from '../models/small-talk.types'

type Replies = Record<SmallTalkKind, string[]>

const REPLIES: Record<Locale, Replies> = {
  [Locale.En]: {
    [SmallTalkKind.Greeting]: [
      'Hi there! I can answer questions about the documents on the left. What would you like to know?',
      'Hello! Ask me anything about your documents, or about how this app works.',
      'Hey! Good to see you. Ask me a question about your documents and I will show you where the answer comes from.',
    ],
    [SmallTalkKind.HowAreYou]: [
      'Doing great, thanks for asking! What can I look up for you in your documents?',
      'All good here! Ready when you are: ask me anything about the documents on the left.',
    ],
    [SmallTalkKind.Thanks]: [
      "You're welcome! Anything else you would like to check in the documents?",
      'Glad I could help! Ask me more whenever you like.',
      'Happy to help! I am here if you have another question.',
    ],
    [SmallTalkKind.Farewell]: [
      'Bye for now! Come back whenever you have another question.',
      'See you! Take care.',
    ],
    [SmallTalkKind.WhoAreYou]: [
      'I am a document assistant. I read the documents you add, answer your questions from them and show numbered sources, so you can check every answer. If the answer is not in the documents, I will tell you instead of guessing. Try asking what this app is for.',
      'I answer questions about your documents (PDF, Word, Excel, Markdown, text or web pages) and always show where an answer came from. Add a document or ask me about this app to start.',
    ],
  },
  [Locale.Uk]: {
    [SmallTalkKind.Greeting]: [
      'Привіт! Я можу відповідати на запитання про документи ліворуч. Що вас цікавить?',
      'Вітаю! Запитуйте що завгодно про ваші документи або про те, як працює цей застосунок.',
      'Привіт! Радий вас бачити. Поставте запитання про документи, і я покажу, звідки взято відповідь.',
    ],
    [SmallTalkKind.HowAreYou]: [
      'Усе чудово, дякую, що запитали! Що знайти для вас у документах?',
      'Усе добре! Я готовий: запитуйте про документи ліворуч.',
    ],
    [SmallTalkKind.Thanks]: [
      'Будь ласка! Чи хочете ще щось перевірити в документах?',
      'Радий допомогти! Питайте ще, коли захочете.',
      'Із задоволенням! Я поруч, якщо з’явиться нове запитання.',
    ],
    [SmallTalkKind.Farewell]: [
      'До побачення! Повертайтеся, коли з’являться нові запитання.',
      'До зустрічі! Бережіть себе.',
    ],
    [SmallTalkKind.WhoAreYou]: [
      'Я помічник для документів. Читаю документи, які ви додаєте, відповідаю на запитання за ними й показую пронумеровані джерела, щоб кожну відповідь можна було перевірити. Якщо відповіді в документах немає, я скажу про це, а не вгадуватиму. Спробуйте запитати, для чого цей застосунок.',
      'Я відповідаю на запитання про ваші документи (PDF, Word, Excel, Markdown, текст або вебсторінки) і завжди показую, звідки взято відповідь. Додайте документ або запитайте про цей застосунок, щоб почати.',
    ],
  },
  [Locale.Cs]: {
    [SmallTalkKind.Greeting]: [
      'Ahoj! Odpovídám na otázky k dokumentům vlevo. Na co se chcete zeptat?',
      'Dobrý den! Ptejte se na cokoli k vašim dokumentům nebo k tomu, jak tato aplikace funguje.',
      'Ahoj! Rád vás vidím. Položte otázku k dokumentům a ukážu vám, odkud odpověď pochází.',
    ],
    [SmallTalkKind.HowAreYou]: [
      'Mám se skvěle, děkuji za optání! Co vám mám v dokumentech najít?',
      'Všechno v pořádku! Jsem připravený: ptejte se na dokumenty vlevo.',
    ],
    [SmallTalkKind.Thanks]: [
      'Rádo se stalo! Chcete ještě něco ověřit v dokumentech?',
      'Jsem rád, že jsem pomohl! Ptejte se dál, kdykoli budete chtít.',
      'S radostí! Jsem tu, kdyby přišla další otázka.',
    ],
    [SmallTalkKind.Farewell]: [
      'Na shledanou! Vraťte se, kdykoli budete mít další otázku.',
      'Měj se! Opatruj se.',
    ],
    [SmallTalkKind.WhoAreYou]: [
      'Jsem asistent pro dokumenty. Čtu dokumenty, které přidáte, odpovídám na otázky z nich a ukazuji očíslované zdroje, takže si každou odpověď můžete ověřit. Pokud odpověď v dokumentech není, řeknu to a nebudu hádat. Zkuste se zeptat, k čemu tato aplikace slouží.',
      'Odpovídám na otázky k vašim dokumentům (PDF, Word, Excel, Markdown, text nebo webové stránky) a vždy ukážu, odkud odpověď pochází. Přidejte dokument nebo se zeptejte na tuto aplikaci.',
    ],
  },
  [Locale.De]: {
    [SmallTalkKind.Greeting]: [
      'Hallo! Ich beantworte Fragen zu den Dokumenten links. Was möchten Sie wissen?',
      'Guten Tag! Fragen Sie mich alles zu Ihren Dokumenten oder dazu, wie diese App funktioniert.',
      'Hallo! Schön, Sie zu sehen. Stellen Sie eine Frage zu Ihren Dokumenten, und ich zeige Ihnen, woher die Antwort stammt.',
    ],
    [SmallTalkKind.HowAreYou]: [
      'Mir geht es bestens, danke der Nachfrage! Was soll ich für Sie in den Dokumenten nachschlagen?',
      'Alles gut! Ich bin bereit: Fragen Sie mich zu den Dokumenten links.',
    ],
    [SmallTalkKind.Thanks]: [
      'Gern geschehen! Möchten Sie noch etwas in den Dokumenten prüfen?',
      'Schön, dass ich helfen konnte! Fragen Sie gern weiter.',
      'Sehr gern! Ich bin da, falls Sie noch eine Frage haben.',
    ],
    [SmallTalkKind.Farewell]: [
      'Auf Wiedersehen! Kommen Sie gern wieder, wenn Sie eine weitere Frage haben.',
      'Bis bald! Passen Sie auf sich auf.',
    ],
    [SmallTalkKind.WhoAreYou]: [
      'Ich bin ein Dokumentenassistent. Ich lese die Dokumente, die Sie hinzufügen, beantworte Fragen dazu und zeige nummerierte Quellen, damit Sie jede Antwort prüfen können. Steht die Antwort nicht in den Dokumenten, sage ich das, statt zu raten. Fragen Sie doch einmal, wofür diese App gedacht ist.',
      'Ich beantworte Fragen zu Ihren Dokumenten (PDF, Word, Excel, Markdown, Text oder Webseiten) und zeige immer, woher eine Antwort stammt. Fügen Sie ein Dokument hinzu oder fragen Sie nach dieser App.',
    ],
  },
}

export type PickIndex = (count: number) => number

export const smallTalkReply = (
  kind: SmallTalkKind,
  language: Locale,
  pick: PickIndex = (count) => randomInt(count),
): string => {
  const variants = REPLIES[language][kind]
  return variants[pick(variants.length)] ?? variants[0] ?? ''
}
