export interface CorpusDocument {
  title: string
  text: string
}

export const EVAL_CORPUS: CorpusDocument[] = [
  {
    title: 'Employee handbook',
    text: `# Employee handbook

## Time off
Every employee gets 25 days of paid vacation per calendar year. Unused days can be carried over until the end of March. Sick leave is paid in full for the first ten days.

## Remote work
Remote work is allowed two days per week after the probation period. The team agrees on the office days in advance so that meetings are not split between rooms and video calls.

## Expenses
Expense reports must be submitted within 14 days after the trip. Receipts are required for every item above 25 euros. Reimbursement is paid together with the next salary.

## Equipment
A laptop is replaced every four years. Broken equipment is reported to the IT desk, which orders a replacement within two working days.`,
  },
  {
    title: 'Personalrichtlinie',
    text: `# Personalrichtlinie

## Urlaub
Alle Mitarbeitenden haben Anspruch auf 28 Urlaubstage pro Kalenderjahr. Nicht genommener Urlaub verfällt am 31. März des Folgejahres, sofern er nicht aus dringenden betrieblichen Gründen übertragen wurde.

## Probezeit und Kündigung
Die Probezeit dauert sechs Monate. In dieser Zeit kann das Arbeitsverhältnis mit einer Frist von zwei Wochen gekündigt werden. Danach gilt eine Kündigungsfrist von drei Monaten zum Monatsende.

## Überstunden
Überstunden werden nur nach Absprache mit der Führungskraft geleistet und durch Freizeitausgleich abgegolten. Eine Auszahlung ist nur in Ausnahmefällen möglich.

## Dienstreisen
Dienstreisen müssen vorab genehmigt werden. Die Reisekostenabrechnung ist innerhalb von vier Wochen einzureichen.`,
  },
  {
    title: 'Smlouva o dílo',
    text: `# Smlouva o dílo

## Cena a platba
Cena díla je 99 000 Kč bez DPH. Zhotovitel vystaví fakturu po předání díla. Faktura je splatná do 30 dnů od vystavení a platí se převodem na účet zhotovitele.

## Záruka
Zhotovitel poskytuje na dílo záruku 24 měsíců od předání. Vady zjištěné v záruční době odstraní bezplatně do deseti pracovních dnů od písemného oznámení.

## Prodlení
Při prodlení s platbou má zhotovitel právo na smluvní pokutu ve výši 0,05 % z dlužné částky za každý den prodlení.

## Ukončení smlouvy
Od smlouvy lze odstoupit pouze písemně a s uvedením důvodu. Odstoupení nabývá účinnosti dnem doručení druhé smluvní straně.`,
  },
  {
    title: 'Політика компанії',
    text: `# Політика компанії

## Відпустка
Кожен працівник має право на 24 календарні дні оплачуваної відпустки на рік. Заяву на відпустку подають керівникові щонайменше за два тижні.

## Оплата рахунків
Рахунки контрагентів оплачують протягом 30 днів після отримання. Рахунки понад десять тисяч гривень погоджує фінансовий директор.

## Безпека
Резервне копіювання даних виконується щоночі. Паролі до робочих систем змінюють кожні 90 днів, а доступ звільнених працівників закривають у день звільнення.

## Підтримка
Технічна підтримка працює з 9:00 до 18:00 у робочі дні. Термінові запити поза цим часом приймає черговий інженер.`,
  },
]
