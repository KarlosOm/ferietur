# Oppsett av Italia-turen

Nettsiden trenger en database (Supabase) og et sted å ligge (Vercel). Begge er gratis for en gruppe på denne størrelsen. Regn med 20–30 minutter. Menyene hos Supabase og Vercel endrer seg av og til, så navnene under kan avvike litt.

Vil du bare se hvordan siden ser ut først? Kjør demoen – den trenger ingenting av dette:

```bash
npm run demo
```

Åpne så http://localhost:3210. Demoen bruker eksempeldata som bare lagres i din nettleser.

---

## 1. Opprett databasen (Supabase)

1. Gå til https://supabase.com, lag en konto og et nytt prosjekt. Velg en region i Europa.
2. Åpne **SQL Editor**, lim inn hele innholdet i `supabase/migrations/0001_init.sql` og trykk **Run**. Gjør deretter det samme med `supabase/migrations/0002_invitasjonslenke.sql`, `supabase/migrations/0003_kart_og_folge.sql` og `supabase/migrations/0004_arrangor_parring.sql`.
3. Gjør deg selv til arrangør. Kjør dette i SQL Editor, med din egen e-postadresse (små bokstaver):

   ```sql
   insert into invites (email, is_organizer) values ('din@epost.no', true);
   ```

> **Har du allerede satt opp databasen?** Kjør bare `supabase/migrations/0003_kart_og_folge.sql` i SQL Editor. Den legger til kartposisjon for husene og muligheten til å være med i en annens følge, og plasserer de ti ferdig utvalgte husene på kartet. Uten den vil lagring av hus og profiler feile. Kjør også `supabase/migrations/0004_arrangor_parring.sql`, som lar arrangøren koble deltagere sammen som par.

## 2. Koble nettsiden til databasen

1. Kopier `.env.example` til `.env.local`.
2. I Supabase finner du prosjektets adresse og API-nøkler under prosjektinnstillingene (API / API Keys). Kopier prosjekt-URL-en til `NEXT_PUBLIC_SUPABASE_URL` og den **offentlige** nøkkelen (kalt *anon* eller *publishable*) til `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. Start siden lokalt og sjekk at innloggingssiden vises på http://localhost:3000:

   ```bash
   npm run dev
   ```

## 3. E-post for innloggingslenker

Supabase sin innebygde e-post er bare ment for testing og er sterkt begrenset, så du trenger en egen avsenderkonto (SMTP). Det enkleste uten eget domene er en Gmail-konto med **app-passord**:

1. Slå på totrinnsbekreftelse på Google-kontoen og lag et app-passord på https://myaccount.google.com/apppasswords.
2. I Supabase: finn SMTP-innstillingene under **Authentication** (e-post / SMTP Settings), slå på *Custom SMTP* og fyll inn:
   - Host: `smtp.gmail.com` · Port: `465`
   - Username: Gmail-adressen · Password: app-passordet
   - Sender email: Gmail-adressen · Sender name: `Italia-turen`
3. (Valgfritt) Under e-postmalene i **Authentication** kan du skrive teksten på norsk. Førstegangsbrukere får malen *Confirm signup*, senere innlogginger *Magic Link* – endre begge.
4. **La «Confirm email» stå på** (standard) under innloggingsinnstillingene for e-post. Tilgangen til siden bygger på at e-postadressen er bekreftet – slås dette av, kan noen utgi seg for en invitert adresse.

## 4. Legg siden ut på nett (Vercel)

1. Legg prosjektet i et privat GitHub-repo.
2. Gå til https://vercel.com, velg **Add New → Project** og importer repoet.
3. Legg inn de samme verdiene som i `.env.local` under **Environment Variables**, og trykk **Deploy**.
4. Du får en adresse, f.eks. `https://italia-turen.vercel.app`. Gå tilbake til Supabase: **Authentication → URL Configuration** og sett
   - *Site URL* til denne adressen
   - *Redirect URLs*: legg til adressen etterfulgt av `/**` (f.eks. `https://italia-turen.vercel.app/**`) og `http://localhost:3000/**`. Stjernene trengs for at invitasjonslenken skal virke.

   Uten dette sender innloggingslenken folk til feil sted.

## 5. E-postvarsler (valgfritt)

Varsler om nye hus, frister og avgjørelser sendes fra den samme SMTP-kontoen. Legg til disse i Vercel (og i `.env.local` om du vil teste lokalt), og deploy på nytt:

| Variabel | Verdi |
| --- | --- |
| `SUPABASE_SERVICE_ROLE_KEY` | Den **hemmelige** nøkkelen samme sted som i steg 2 (kalt *service_role* eller *secret*). **Skal aldri deles eller legges i GitHub.** |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Samme som i steg 3 |
| `SMTP_FROM` | Avsenderadressen |
| `NEXT_PUBLIC_SITE_URL` | Adressen fra steg 4 |
| `CRON_SECRET` | En lang, tilfeldig tekst. Beskytter den daglige påminnelsesjobben. |

Påminnelser sendes automatisk to dager før en frist til dem som ikke har svart (`vercel.json` kjører jobben hver morgen).

## 6. Inviter gjengen

1. Logg inn på siden med din egen e-post.
2. Gå til **Arrangør** og sett perioden dere velger datoer innenfor.
3. Inviter på én av to måter: trykk **Lag invitasjonslenke** og del lenken i f.eks. Messenger (hver person melder seg inn med egen e-post), eller legg inn e-postadressene til deltagerne selv. Slå av lenken når alle er inne.
4. (Valgfritt) Legg inn de fire Novasol-husene gruppen har vurdert: lim inn `supabase/seed-hus.sql` i SQL Editor og kjør den. Gjør dette etter at du selv har logget inn én gang. Husene gruppen har valgt ut (Utkast 1 og 2) ligger i `supabase/utkast-hus.sql` og legges inn på samme måte.
5. Bruker du ikke invitasjonslenken, sender du dem adressen til nettsiden. De skriver inn e-posten sin, får en lenke, og er inne.

Tips til deltagerne: åpne innloggingslenken i den vanlige nettleseren på mobilen (ikke inne i e-postappen) – da forblir de innlogget. Siden kan også legges på hjemskjermen.

## Feilsøking

- **«Ikke invitert ennå»** – e-posten står ikke i deltagerlisten, eller er skrevet annerledes enn den personen logger inn med.
- **Lenken i e-posten åpner feil side** – sjekk *Site URL* og *Redirect URLs* (steg 4).
- **Ingen e-post kommer** – sjekk SMTP-innstillingene (steg 3) og søppelpost.
