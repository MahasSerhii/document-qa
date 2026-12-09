import type { MessageKey } from './en'

export const de: Record<MessageKey, string> = {
  'app.title': 'Dokumenten-Fragen',
  'app.subtitle':
    'Stellen Sie Fragen zu Ihren Dokumenten und erhalten Sie Antworten mit Quellenangaben.',
  'language.label': 'Sprache',
  'documents.title': 'Dokumente',
  'documents.empty':
    'Noch keine Dokumente. Laden Sie eine Datei hoch oder fügen Sie eine öffentliche URL hinzu.',
  'documents.upload': 'Datei hochladen',
  'documents.uploadHint':
    'PDF, Bilder (PNG, JPG, WEBP), DOCX, Excel (XLS, XLSX), Markdown oder Text, bis 10 MB.',
  'documents.delete': 'Löschen',
  'documents.chunks': '{count} Abschnitte',
  'documents.listLabel': 'Ihre Quellen',
  'documents.count': '{count} Einträge',
  'preview.title': 'Dokumentvorschau',
  'preview.close': 'Vorschau schließen',
  'preview.loading': 'Dokument wird geladen...',
  'preview.openPage': 'Seite öffnen',
  'preview.empty': 'Dieses Dokument enthält keinen lesbaren Text.',
  'preview.quoteNotFound': 'Die zitierte Passage wurde im Text nicht gefunden.',
  'preview.open': 'Vorschau',
  'preview.viewInDocument': 'Im Dokument anzeigen',
  'documents.search.label': 'Quellen durchsuchen',
  'documents.search.placeholder': 'Nach Name oder Beschreibung suchen...',
  'documents.noMatches': 'Kein Dokument entspricht der Suche.',
  'documents.url.label': 'Öffentliche URL (optional)',
  'documents.url.placeholder': 'https://example.com/docs',
  'documents.url.submit': 'Hinzufügen',
  'status.pending': 'Wartet',
  'status.processing': 'Wird verarbeitet',
  'status.ready': 'Bereit',
  'status.failed': 'Fehlgeschlagen',
  'chat.title': 'Stellen Sie eine Frage',
  'chat.question.label': 'Ihre Frage',
  'chat.question.placeholder': 'Was steht in der Dokumentation über...?',
  'chat.ask': 'Fragen',
  'chat.asking': 'Suche...',
  'chat.stop': 'Stoppen',
  'chat.stopped': 'Gestoppt.',
  'chat.mode.label': 'Suchmodus',
  'chat.mode.keyword': 'Stichwort',
  'chat.mode.vector': 'Vektor',
  'chat.mode.hybrid': 'Hybrid',
  'chat.citations.title': 'Quellen',
  'chat.citation.page': 'Seite {page}',
  'chat.usage': 'Tokens: {tokensIn} ein / {tokensOut} aus, {cost} USD, {latency} ms',
  'chat.retrieval': 'Suche: {mode}, {passages} Passagen geprüft',
  'answer.notFound': 'Auf Grundlage dieser Dokumente weiß ich es nicht.',
  'dictation.start': 'Diktat starten',
  'dictation.stop': 'Diktat beenden',
  'dictation.listening': 'Ich höre zu...',
  'dictation.unsupported':
    'Diktat ist in diesem Browser nicht verfügbar. Bitte tippen Sie stattdessen.',
  'dictation.denied': 'Der Mikrofonzugriff wurde verweigert. Bitte tippen Sie stattdessen.',
  'dictation.failed': 'Das Diktat ist fehlgeschlagen. Bitte tippen Sie stattdessen.',
  'dictation.privacy':
    'Audio kann vom Hersteller Ihres Browsers verarbeitet werden. Hier wird nichts gespeichert.',
  'validation.required': 'Dieses Feld ist erforderlich.',
  'validation.tooLong': 'Dieser Text ist zu lang.',
  'validation.invalidUrl': 'Geben Sie eine gültige http- oder https-URL ein.',
  'error.VALIDATION_FAILED': 'Einige Felder sind ungültig.',
  'error.DOCUMENT_NOT_FOUND': 'Dokument nicht gefunden.',
  'error.QUERY_NOT_FOUND': 'Anfrage nicht gefunden.',
  'error.UNSUPPORTED_FILE_TYPE': 'Dieser Dateityp wird nicht unterstützt.',
  'error.FILE_TOO_LARGE': 'Die Datei ist zu groß.',
  'error.TOO_MANY_DOCUMENTS': 'Dokumentenlimit erreicht. Löschen Sie zuerst eines.',
  'error.CAPACITY_REACHED': 'Der Demo-Speicher ist gerade voll. Versuchen Sie es später erneut.',
  'error.INGESTION_FAILED': 'Das Dokument konnte nicht verarbeitet werden.',
  'error.URL_BLOCKED': 'Diese URL ist nicht erlaubt.',
  'error.URL_FETCH_FAILED': 'Die Seite konnte nicht abgerufen werden.',
  'error.BUDGET_EXCEEDED': 'Das Demo-Budget für diesen Monat ist aufgebraucht.',
  'error.LLM_DISABLED': 'KI-Antworten sind vorübergehend abgeschaltet.',
  'error.LLM_FAILED': 'Der KI-Anbieter ist fehlgeschlagen. Versuchen Sie es erneut.',
  'error.AUDIO_INVALID': 'Das Audio konnte nicht verwendet werden.',
  'error.INTERNAL_ERROR': 'Etwas ist schiefgelaufen.',
  'error.unexpectedResponse':
    'Der Server hat eine unerwartete Antwort gesendet. Prüfen Sie, ob die API läuft.',
  'error.network': 'Netzwerkfehler. Prüfen Sie Ihre Verbindung.',
  'error.reference': 'Fehlernummer: {reference}',
  'toast.close': 'Schließen',
  'info.label': 'Weitere Informationen',
  'info.documentsUrl':
    'Fügen Sie die Adresse einer öffentlichen Webseite ein. Private oder lokale Adressen werden blockiert, und die robots.txt der Seite wird beachtet. Der Text wird in Abschnitte geteilt und indiziert.',
  'header.bookMeeting': 'Termin buchen',
  'header.guide': 'Kurzanleitung',
  'welcome.title': 'Willkommen bei Document Q&A',
  'welcome.close': 'Schließen',
  'welcome.intro': 'Drei kurze Schritte, dann sind Sie startklar. Alles läuft auf Ihrem Computer.',
  'welcome.step1.title': 'Dokument hinzufügen',
  'welcome.step1.body':
    'Laden Sie eine PDF-, Word-, Excel-, Text- oder Bilddatei hoch (bis 10 MB) oder fügen Sie eine öffentliche Webadresse ein. Ein kurzes Demodokument ist schon da, Sie können also sofort die erste Frage stellen. Warten Sie, bis der Status Bereit anzeigt.',
  'welcome.step2.title': 'Wählen Sie, wer die Antworten schreibt',
  'welcome.step2.body':
    'Die Standardeinstellung ist eine Offline-Demo, die nur Passagen aus Ihrem Text zitiert. Für echte Antworten öffnen Sie das Modellmenü neben dem Fragefeld und wählen Modelle konfigurieren: nutzen Sie ein kostenloses Modell auf Ihrem Computer (Ollama) oder fügen Sie Ihren eigenen OpenAI- oder Claude-Schlüssel ein. Der Schlüssel wird beim Schließen des Tabs vergessen.',
  'welcome.step3.title': 'Frage stellen',
  'welcome.step3.body':
    'Die Antwort erscheint nach und nach mit nummerierten Quellenangaben. Ein Klick auf eine Angabe zeigt die genaue Passage. Enthalten Ihre Dokumente die Antwort nicht, sagt die App das, statt zu raten.',
  'welcome.models': 'Modell einrichten',
  'welcome.start': 'Verstanden',
  'welcome.ollama.title': 'Optional: Kostenlose lokale Modelle installieren (Ollama)',
  'welcome.ollama.intro':
    'Ollama ist optional: Überspringen Sie es, wenn Sie OpenAI, Claude oder den Offline-Modus nutzen. Ollama führt die Modelle auf Ihrem Computer aus, es verlassen also keine Daten das Gerät. Sie brauchen etwa 6 GB Speicherplatz und 8 GB RAM.',
  'welcome.ollama.mac.title': 'Mac',
  'welcome.ollama.mac.body':
    'Laden Sie die App herunter und öffnen Sie sie, oder nutzen Sie Homebrew im Terminal.',
  'welcome.ollama.windows.title': 'Windows',
  'welcome.ollama.windows.body':
    'Laden Sie das Installationsprogramm herunter und führen Sie es aus (Ollama startet danach von selbst), oder nutzen Sie diesen Befehl in PowerShell.',
  'welcome.ollama.pull.title': 'Modelle herunterladen',
  'welcome.ollama.pull.body':
    'Öffnen Sie das Terminal (Mac) oder PowerShell (Windows) und führen Sie beide Befehle aus. Das erste ist das Suchmodell, das zweite schreibt die Antworten.',
  'welcome.ollama.light':
    'Wenig Arbeitsspeicher? Nutzen Sie statt des zweiten Befehls ein leichteres Antwortmodell:',
  'welcome.ollama.done':
    'Wenn die Downloads fertig sind, öffnen Sie das Modellmenü neben dem Fragefeld erneut: Ihre Modelle erscheinen nach wenigen Sekunden unter Lokal. Ein Neustart ist nicht nötig.',
  'footer.modelNote':
    'Die Qualität der Antworten hängt vom gewählten Modell ab. Eine schwache Antwort heißt nicht, dass die App defekt ist: Probieren Sie ein anderes Modell.',
  'footer.copyright': '© {year} {name}. Alle Rechte vorbehalten.',
  'chat.new': 'Neuer Chat',
  'feedback.title': 'Wie gefällt Ihnen die Demo?',
  'feedback.question':
    'Wie gefällt Ihnen diese Demo? Schreiben Sie, was gut funktioniert hat, was verwirrend war und was Sie verbessern oder ergänzen würden.',
  'feedback.rating.label': 'Ihre Bewertung',
  'feedback.rating.star': '{count} von 5',
  'feedback.comment.label': 'Ihre Kommentare und Empfehlungen',
  'feedback.comment.placeholder':
    'Zum Beispiel: was Ihnen gefallen hat, was unklar war, welche Funktion fehlt...',
  'feedback.privacy':
    'Dieses Feedback wird nur per E-Mail an den Autor gesendet, um die Qualität der Demo zu verbessern. „Senden“ öffnet Ihr E-Mail-Programm mit der fertigen Nachricht. Auf einem Server wird nichts gespeichert; Ihre Dokumente und Chats bleiben auf Ihrem Computer.',
  'feedback.never': 'Nicht mehr anzeigen',
  'feedback.submit': 'Senden',
  'feedback.later': 'Später anzeigen',
  'feedback.close': 'Schließen',
  'feedback.thanks':
    'Vielen Dank! Ihr E-Mail-Programm sollte sich mit der fertigen Nachricht öffnen: Sie müssen sie nur absenden. Falls nichts aufging, schreiben Sie an {email}.',
  'privacy.link': 'Datenschutz',
  'privacy.title': 'Datenschutzerklärung und Hinweis',
  'privacy.close': 'Schließen',
  'usage.link': 'Nutzung',
  'usage.title': 'Token-Nutzung',
  'usage.close': 'Schließen',
  'usage.intro':
    'Tokens und geschätzte Kosten jedes Modellaufrufs dieses Servers: Embeddings Ihrer Dokumente und Fragen, Antworten und Diktat.',
  'usage.loading': 'Nutzung wird geladen...',
  'usage.today': 'Heute',
  'usage.month': 'Diesen Monat',
  'usage.calls': 'Aufrufe',
  'usage.tokensIn': 'Tokens ein',
  'usage.tokensOut': 'Tokens aus',
  'usage.cost': 'Kosten (USD)',
  'usage.byKind': 'Diesen Monat nach Art',
  'usage.daily': 'Letzte 14 Tage (Tokens pro Tag)',
  'usage.byModel': 'Diesen Monat nach Modell',
  'usage.chartDaily': 'Tokens pro Tag, Eingabe und Ausgabe',
  'usage.chartModels': 'Tokens diesen Monat nach Modell',
  'usage.modelCaption': '{kind} · {tokens} Tokens · {cost} USD',
  'usage.dayCaption': '{day}: {tokens} Tokens, {cost} USD',
  'usage.empty':
    'Noch keine Modellaufrufe. Stellen Sie eine Frage oder laden Sie ein Dokument hoch und kommen Sie zurück.',
  'usage.budget': 'Budget: {used} von {budget} USD diesen Monat verbraucht.',
  'usage.note':
    'Es gibt keine Konten, daher teilen sich alle, die diesen Server nutzen, die Zahlen. Meldet ein Modell keine Tokens, werden sie aus dem Text geschätzt.',
  'usage.kind.embedding': 'Embeddings',
  'usage.kind.chat': 'Antworten',
  'usage.kind.transcription': 'Diktat',
  'privacy.intro':
    'Dies ist eine Demo, die Sie auf Ihrem eigenen Computer ausführen. Dahinter steht kein gehosteter Dienst: Der Autor erhält weder Ihre Dokumente noch Ihre Fragen oder Antworten.',
  'privacy.local.title': 'Was auf Ihrem Computer gespeichert wird',
  'privacy.local.body':
    'Ihre Dokumente (extrahierter Text und Suchindex), Ihre Fragen und Antworten mit Quellen und Kostenangaben sowie ein Gesprächsgedächtnis, das 24 Stunden nach Ihrer letzten Nachricht bestehen bleibt. Alles liegt in Postgres auf Ihrem Rechner. Ihr Browser merkt sich eine anonyme Kennung für dieses Gedächtnis, Ihre Sprache, Ihre Modelleinstellungen (einschließlich eines API-Schlüssels, falls Sie einen eingeben) und den Zeitpunkt des Feedback-Fensters. Die anonyme Kennung in Ihrem Browser bestimmt auch, welche Dokumente Sie sehen: Andere Besucher sehen Ihre Dateien nie, und hochgeladene Dokumente werden nach einigen Tagen (standardmäßig 7) automatisch gelöscht.',
  'privacy.shared.title': 'Was Ihren Computer verlässt',
  'privacy.shared.body':
    'Nur das, was das von Ihnen gewählte Modell braucht: Ihre Frage und die am besten passenden Textstellen gehen an diesen Anbieter (OpenAI, Anthropic, jeden kompatiblen Dienst), ebenso Textstellen und Fragen für die Such-Embeddings. Bei einem lokalen Ollama-Modell verlässt nichts Ihren Rechner. E-Mail-Adressen und Telefonnummern werden vor dem Senden maskiert. Beim Hinzufügen einer Webseite lädt Ihr Computer diese herunter; beim Diktieren geht die Aufnahme an den Spracherkennungsdienst. Jeder Anbieter verarbeitet Daten nach seinen eigenen Richtlinien.',
  'privacy.none.title': 'Was die App nicht tut',
  'privacy.none.body':
    'Keine Konten, keine Analyse, keine Werbung, keine Tracking-Cookies und kein verstecktes Senden von Daten an den Autor.',
  'privacy.feedback.title': 'Feedback',
  'privacy.feedback.body':
    'Feedback verlässt Ihren Computer nur, wenn Sie im Feedback-Fenster auf „Senden“ drücken. Das öffnet eine E-Mail an den Autor mit Ihrem Text, die Sie selbst absenden.',
  'privacy.control.title': 'Ihre Kontrolle',
  'privacy.control.body':
    'Löschen Sie ein Dokument, um Text und Index zu entfernen. „Neuer Chat“ löscht das Gesprächsgedächtnis. Das Löschen der Websitedaten im Browser entfernt die anonyme Kennung und Ihre Einstellungen. Das Stoppen der Container samt Volumes (docker compose down -v) entfernt alles in den Datenbanken.',
  'privacy.demo.title': 'Hinweis zur Demo',
  'privacy.demo.body':
    'Dies ist eine Demonstration, bereitgestellt wie sie ist, ohne Gewähr. Antworten können falsch oder unvollständig sein, prüfen Sie daher die angegebenen Quellen. Laden Sie keine vertraulichen Dokumente oder personenbezogenen Daten anderer hoch, wenn Sie diese nicht mit dem gewählten Modellanbieter teilen dürfen.',
  'privacy.contact.title': 'Kontakt',
  'privacy.contact.body': 'Fragen zu diesem Hinweis: {email}.',
  'chat.empty': 'Stellen Sie Ihre erste Frage. Ihr Gespräch erscheint hier.',
  'chat.edit': 'Bearbeiten',
  'chat.edit.cancel': 'Abbrechen',
  'chat.edit.send': 'Speichern und erneut senden',
  'settings.title': 'Modelleinstellungen',
  'settings.close': 'Schließen',
  'settings.provider.label': 'Anbieter',
  'settings.model.label': 'Modell',
  'settings.model.placeholder': 'Vorschlag wählen oder Modellnamen eingeben',
  'settings.baseUrl.label': 'API-Adresse',
  'settings.baseUrl.placeholder': 'https://api.example.com/v1',
  'settings.apiKey.label': 'API-Schlüssel',
  'settings.apiKey.placeholder': 'Schlüssel einfügen',
  'settings.apiKey.note':
    'Der Schlüssel bleibt nur in diesem Browser-Tab und wird beim Schließen vergessen. Er wird nur mit Ihren Fragen gesendet, und der Server speichert ihn nie.',
  'settings.save': 'Speichern',
  'settings.unavailable': 'nicht verfügbar',
  'settings.localHint':
    'Keine lokalen Modelle gefunden. Starten Sie Ollama und setzen Sie OLLAMA_BASE_URL auf dem Server.',
  'info.provider':
    'Wählen Sie, wer die Antwort schreibt: das eigene Modell des Servers, ein Modell auf Ihrem Computer über Ollama oder ein Cloud-Dienst mit Ihrem eigenen API-Schlüssel.',
  'info.model':
    'Der genaue Modellname. Vorschläge werden angezeigt, aber jeder Name, den Ihr Anbieter unterstützt, funktioniert.',
  'info.apiKey':
    'Erforderlich für ChatGPT, Claude und andere Cloud-Dienste. Die Nutzung wird Ihrem eigenen Konto berechnet.',
  'info.baseUrl':
    'Adresse eines beliebigen OpenAI-kompatiblen Dienstes, zum Beispiel https://api.groq.com/openai/v1.',
  'validation.apiKeyRequired': 'Geben Sie Ihren API-Schlüssel ein.',
  'validation.apiKeyRejected': 'Der Anbieter hat diesen API-Schlüssel abgelehnt.',
  'settings.searchOffline':
    'Die Suche auf diesem Server läuft im Demomodus (LLM_PROVIDER=fake), findet Textstellen daher nicht nach Bedeutung, und selbst ein gutes Modell antwortet oft „Ich weiß es nicht“. Setzen Sie in .env LLM_PROVIDER=ollama oder openai, starten Sie das Backend neu und laden Sie die Dokumente erneut hoch.',
  'settings.model.default': 'Standard',
  'settings.model.choose': 'Modell wählen',
  'settings.model.other': 'Andere (Namen eingeben)...',
  'settings.models.needKey':
    'Geben Sie Ihren API-Schlüssel ein, dann erscheinen hier die Modelle, die Sie nutzen können.',
  'settings.models.loading': 'Ihre Modelle werden geladen...',
  'settings.configure': 'Modelle konfigurieren...',
  'info.mode':
    'Bevor die App antwortet, sucht sie in Ihren Dokumenten zuerst die relevantesten Textstellen. Der Suchmodus legt fest, wie sie dabei vorgeht:',
  'info.mode.keyword':
    'findet Textstellen, die Ihre exakten Wörter enthalten. Am besten für Namen, Codes und Zahlen.',
  'info.mode.vector':
    'findet Textstellen mit ähnlicher Bedeutung, auch wenn die Wörter abweichen. Am besten für allgemeine Fragen.',
  'info.mode.hybrid':
    'kombiniert beides und reiht die Ergebnisse gemeinsam. Meist am genauesten, daher die Voreinstellung.',
  'error.DOCUMENT_PROTECTED':
    'Das integrierte Demo-Dokument kann nicht geändert oder gelöscht werden.',
  'documents.edit': 'Beschreibung bearbeiten',
  'documents.description.label': 'Beschreibung',
  'documents.description.placeholder': 'Worum geht es in dieser Datei?',
  'documents.description.save': 'Speichern',
  'documents.default': 'Integriert',
  'documents.useAsSource': 'Als Quelle verwenden',
  'documents.activated': '„{title}“ wurde zu den Quelldaten hinzugefügt.',
  'documents.deactivated': '„{title}“ wurde aus den Quelldaten entfernt.',
  'documents.defaultDescription':
    'Sie können beliebige Fragen zu dieser App stellen: Technik-Stack, Funktionen, Funktionsweise und mehr.',
}
