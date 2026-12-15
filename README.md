# SOLAVOL Cockpit

## Bewertungen

Die öffentliche Seite liegt unter `/bewertungen`. Der direkte Google-Link bleibt für jede Sternezahl gleich. Privates Feedback kann über einen persönlichen Einladungslink eingereicht werden. Beim allgemeinen Link öffnet sich für privates Feedback das E-Mail-Programm.

Im Cockpit unter `/admin` → **Google & Bewertungen** → **Bewertungen** können freigegebene Nutzer eine E-Mail nach der Projektabnahme direkt versenden oder bis zu 30 Tage im Voraus planen. Termine werden in der lokalen Gerätezeit eingegeben. Der Verlauf zeigt sie in deutscher Zeit. Resend übernimmt den geplanten Versand. Private Rückmeldungen auf persönliche Einladungen erscheinen im Verlauf nach dem Aktualisieren.

### Einrichtung

1. Die SQL-Migration unter `supabase/migrations` in der SOLAVOL-Datenbank anwenden.
2. `NEXT_PUBLIC_SUPABASE_URL` und `NEXT_PUBLIC_SUPABASE_ANON_KEY` für diese Datenbank setzen. Den `SUPABASE_SERVICE_ROLE_KEY` ausschließlich serverseitig setzen.
3. Die bestätigten E-Mail-Adressen berechtigter Cockpit-Nutzer als kommagetrennte Liste in `SOLAVOL_REVIEW_ADMIN_EMAILS` hinterlegen. Die Anmeldung läuft über `/login`.
4. Die Absenderdomain bei Resend verifizieren. `RESEND_API_KEY`, `SOLAVOL_REVIEW_FROM_EMAIL` und `SOLAVOL_REVIEW_PUBLIC_URL` auf dem Server setzen. Letztere Variable enthält die öffentlich erreichbare HTTPS-Adresse des Deployments. Vor dem ersten Kundenversand mit einer internen Testadresse prüfen, dass der Einladungslink ohne Anmeldung öffnet und das Feedback im Cockpit erscheint.
5. Vor dem ersten Live-Versand die Angaben zur Verarbeitung von Bewertungsanfragen und privatem Feedback in der verlinkten Datenschutzerklärung auf diese Bereitstellung abstimmen.

Die Dienste bestätigen Annahme und Planung. Der Verlauf zeigt keine Zustellbestätigung. Persönliche Einladungslinks nehmen für 90 Tage ab Versandtermin eine Rückmeldung entgegen. Kunden und Projektnummer werden beim Anlegen manuell erfasst, da das vorhandene Demo-CRM keine echten Projektabnahmen liefert.
