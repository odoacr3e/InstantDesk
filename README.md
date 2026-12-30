# InstantDesk

Dashboard personale per gestire i propri ticket **Freshdesk**. Raccoglie in un solo posto i ticket assegnati all'agente, quelli in cui l'ultima risposta è del cliente e le note private dei colleghi che aspettano una risposta.

## Funzionalità

- **Registrazione e login** con email e password (hash con bcrypt), sessione con JWT in cookie `httpOnly`.
- **Logout con invalidazione del token**: il JWT va in blacklist su Redis per il tempo che gli resta e i refresh token vengono revocati.
- **Collegamento a Freshdesk**: al primo accesso un popup chiede la chiave API. La chiave viene verificata su Freshdesk, la sua email deve coincidere con quella dell'account InstantDesk, e viene salvata **cifrata** (AES-256-GCM).
- **Chiave non più valida**: se la chiave viene reimpostata su Freshdesk, le pagine dei ticket mostrano un popup per inserire quella nuova.
- **Home** con saluto, pulsante verso il portale Freshdesk e tre schede con i numeri.
- **Tre sezioni di ticket**: Assegnati a me, Da rispondere, Note in attesa.
- **Profilo** (`/me`) con dati dell'agente, ID Freshdesk e chiave API in sola lettura (nascosta di default).

## Le tre sezioni

| Sezione | Percorso | Cosa mostra |
|---|---|---|
| Assegnati a me | `/tickets/assigned` | Ticket assegnati all'agente con stato attivo, cioè né risolti né chiusi. Paginati. |
| Da rispondere | `/tickets/unanswered` | Ticket assegnati all'agente in cui l'ultimo messaggio pubblico è del cliente, cioè non inviato da `assistenza@e-vt.it`. |
| Note in attesa | `/tickets/notes` | Ticket in cui un collega ha scritto una **nota privata** e dopo l'agente non ha più scritto nulla. |

### Regole di "Da rispondere"

- Conta solo l'ultimo messaggio **pubblico**: le note private vengono ignorate.
- Un messaggio è del cliente se Freshdesk lo segna come in arrivo (`incoming`) e il mittente non è l'indirizzo di supporto.
- Un ticket **unito** a un altro dopo l'ultimo messaggio del cliente è considerato gestito (nota privata "…sono stati uniti in questo ticket").
- Nella pagina i più recenti sono in cima. Nella home il conteggio usa il più vecchio per scrivere "il più vecchio aspetta da N giorni".

### Regole di "Note in attesa"

- Contano solo le **note private** di colleghi, quindi non quelle scritte dall'agente.
- Le due note create dall'unione di ticket ("Unito dal ticket…" e "…uniti in questo ticket") sono escluse.
- Sui ticket **assegnati all'agente** conta qualsiasi nota di un collega.
- Sui ticket **di altri** conta solo se l'email dell'agente è tra i destinatari della nota (`to`, `cc`, `bcc`) o compare nel testo. Vengono controllati solo i ticket attivi aggiornati negli ultimi `NOTES_SCAN_DAYS` giorni (30 di default).
- Il ticket sparisce dall'elenco quando l'agente scrive qualcosa (risposta o nota) dopo la nota.

## Stack

| Parte | Tecnologia |
|---|---|
| Framework | Next.js (App Router, Turbopack) e React |
| Linguaggio | TypeScript |
| Database | PostgreSQL su Supabase, accesso con Prisma |
| Cache e blacklist JWT | Redis (`ioredis`) |
| Autenticazione | `jsonwebtoken`, `bcryptjs` |
| Validazione | Zod |
| Icone | `lucide-react` |
| Stili | CSS Modules con variabili globali in `globals.css` |

## Requisiti

- Node.js (versione compatibile con la versione di Next.js in uso)
- Un progetto Supabase con la tabella `users`
- Un'istanza Redis raggiungibile (in locale basta `redis-server`)
- Un account Freshdesk con una chiave API personale

## Installazione

```bash
# 1. Dipendenze
npm install

# 2. Variabili d'ambiente (vedi sotto)
cp .env.example .env.local   # oppure crea il file a mano

# 3. Redis in locale
redis-server

# 4. Avvio
npm run dev
```

L'app risponde su `http://localhost:3000`.

### Prisma

Il client viene generato in `generated/prisma`. Con la CLI di Prisma 8 usata nel progetto il flusso è:

```bash
npx prisma contract infer --db "<DATABASE_URL>"   # legge il database e scrive il contratto
npx prisma contract emit                           # genera i file letti dall'ORM
```

Dopo ogni modifica allo schema, rigenera il client e **riavvia** `npm run dev`.

### Tabella `users`

```prisma
model users {
  id                 BigInt  @id @default(autoincrement())
  nome               String? @db.VarChar(100)
  cognome            String? @db.VarChar(100)
  api_key            String?                       // chiave Freshdesk, cifrata
  email              String  @unique(map: "users_email_unique") @db.VarChar(255)
  agent_type         String? @db.VarChar(200)
  freshdesk_agent_id BigInt?
  password           String                        // hash bcrypt
}
```

Se la colonna manca sul database:

```sql
ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS freshdesk_agent_id BIGINT;
```

## Variabili d'ambiente

Il file è `.env.local`. **Non va mai aggiunto a Git.**

| Variabile | Obbligatoria | Descrizione |
|---|---|---|
| `DATABASE_URL` | sì | Connessione PostgreSQL (Supabase). |
| `JWT_SECRET` | sì | Segreto per firmare i JWT. L'app non parte se manca. |
| `ENCRYPTION_KEY` | sì | 64 caratteri esadecimali per cifrare la chiave API. |
| `FRESHDESK_DOMAIN` | sì | Solo l'host, ad esempio `azienda.freshdesk.com`, senza `https://` né `/` finale. |
| `JWT_TTL` | no | Durata del JWT, con unità (`15m`). Default `15m`. |
| `REFRESH_TTL` | no | Durata del refresh token (`7d`). Default `7d`. |
| `HASH_SALT` | no | Round di bcrypt. Default `10`. |
| `SUPPORT_EMAIL` | no | Indirizzo con cui si risponde ai clienti. Default `assistenza@e-vt.it`. |
| `NOTES_SCAN_DAYS` | no | Giorni di ticket di altri controllati per le note. Default `30`. |
| `NOTES_SCAN_MAX_TICKETS` | no | Massimo di ticket di altri letti per le note. Default `150`. |

Solo per il debug (da togliere a prove finite): `DEBUG_TICKET=<id>`, `DEBUG_NOTES=<id>` oppure `DEBUG_NOTES=all`.

```env
DATABASE_URL=postgresql://utente:password@host:5432/postgres
JWT_SECRET=
ENCRYPTION_KEY=
FRESHDESK_DOMAIN=azienda.freshdesk.com
JWT_TTL=15m
REFRESH_TTL=7d
```

Per generare i segreti:

```bash
openssl rand -hex 32      # ENCRYPTION_KEY
openssl rand -base64 48   # JWT_SECRET
```

> **Attenzione:** se cambi `ENCRYPTION_KEY` dopo aver salvato delle chiavi API, non si potranno più decifrare e ogni utente dovrà reinserirla.

Next legge le variabili solo all'avvio: dopo ogni modifica riavvia il server. Prisma carica per default `.env` e non `.env.local`.

## Struttura del progetto

```text
src/
├── proxy.ts                      # protegge le pagine: senza JWT valido → /login
├── app/
│   ├── login/ · register/        # pagine pubbliche
│   ├── (protected)/              # route group: richiede login
│   │   ├── layout.tsx            # Suspense + controllo chiave API
│   │   ├── page.tsx              # home con le tre schede
│   │   ├── me/                   # profilo
│   │   └── tickets/
│   │       ├── assigned/
│   │       ├── unanswered/
│   │       └── notes/
│   └── api/
│       ├── auth/                 # login, register, logout
│       └── freshdesk/connect/    # verifica e salva la chiave API
├── components/
│   ├── navbar/                   # navbar, link, menu utente
│   ├── auth/                     # popup chiave API
│   ├── account/                  # campo chiave in sola lettura, logout
│   └── home/                     # schede con i conteggi
└── lib/
    ├── auth.ts                   # JWT, blacklist, refresh token, withAuth
    ├── encryption.ts             # AES-256-GCM
    ├── freshdesk.ts              # client Freshdesk e logica delle sezioni
    ├── query.ts                  # query Prisma
    ├── prisma.ts · redis.ts
    └── validator.ts              # schemi Zod
```

La struttura è indicativa: i percorsi delle pagine di login e registrazione dipendono da come sono organizzati nel repository.

## Come funziona

### Autenticazione

1. `POST /api/auth/login` verifica le credenziali e chiama `createJwt`, che imposta due cookie: `jwt_token` (percorso `/`) e `refresh_token` (percorso `/api/auth/refresh`).
2. Il JWT contiene solo l'`id` dell'utente: l'email e gli altri dati si leggono dal database a ogni richiesta (`getCurrentUser`, in `cache()` di React).
3. `proxy.ts` blocca le pagine per chi non ha un token valido. Gli endpoint usano `withAuth`, che risponde 401/403 in JSON.
4. Il logout mette il JWT in blacklist su Redis (`blacklist:<hash>`) per il tempo rimanente e cancella i cookie.

### Collegamento Freshdesk

1. Se l'utente non ha una chiave, il layout protetto mostra il popup.
2. `POST /api/freshdesk/connect` chiama `GET /api/v2/agents/me` con la chiave, controlla che l'email coincida e salva chiave cifrata, `freshdesk_agent_id`, nome, cognome e tipo di agente.
3. Con `replace: true` lo stesso endpoint sostituisce una chiave già salvata, ad esempio dopo un reset su Freshdesk.

### Chiamate a Freshdesk e rate limit

- Endpoint usati: `/search/tickets`, `/tickets`, `/tickets/{id}/conversations`, `/agents/{id}`, `/agents/me`.
- Il limite di richieste al minuto è **per account** e dipende dal piano. Su un 429 il client aspetta e riprova fino a due volte.
- Le conversazioni dei ticket sono messe in cache su Redis per un'ora. La chiave contiene `updated_at`, quindi un ticket modificato viene riletto da solo.

## Stati dei ticket

Gli stati sono quelli del portale e vanno mantenuti allineati in più punti.

| Id | Stato | Considerato attivo |
|---|---|---|
| 2 | Aperto | sì |
| 3 | In attesa | sì |
| 4 | Risolto | no |
| 5 | Chiuso | no |
| 6 | In attesa del cliente | sì |
| 7 | In attesa di terzi | sì |
| 8 | In lavorazione | sì |

Per aggiungere uno stato nuovo:

1. aggiungi l'id a `ACTIVE_STATUSES` in `src/lib/freshdesk.ts`;
2. aggiungi la riga alla mappa `STATUS` nelle tre pagine dei ticket;
3. aggiungi le variabili colore in `globals.css` e la regola `.statusN` in `tickets/assigned/page.module.css`.

I colori degli stati sono variabili globali (`--status-*`): per cambiarne uno si modifica un solo punto in `globals.css`.

## Note di sicurezza

- Le password sono salvate con hash bcrypt; il confronto va fatto sempre nel login.
- La chiave API Freshdesk è cifrata nel database e non viene mai restituita dalle API. Viene però passata ai Server Components che la mostrano in `/me` e nel menu utente, quindi arriva nei dati della pagina anche se il campo la nasconde.
- Il popup della chiave non è una protezione: le pagine e gli endpoint che chiamano Freshdesk controllano la configurazione per conto loro.
- Il file `.env.local` e le password del database non devono finire nel repository né nelle chat. Se una password è stata condivisa per sbaglio, rigenerala da Supabase.

## Risoluzione dei problemi

| Sintomo | Causa probabile | Cosa fare |
|---|---|---|
| `Can't reach database server` | Rete, DNS, VPN, progetto Supabase in pausa | Controlla il progetto su Supabase e prova `nslookup` e `nc -vz <host> 5432`. |
| Login riuscito ma si torna a `/login` | Cookie `jwt_token` non impostato o token rifiutato | Controlla `Set-Cookie` nella risposta del login e che `JWT_TTL` abbia l'unità (`15m`). |
| `Do not know how to serialize a BigInt` | Un campo `BigInt` finito in `NextResponse.json` | Non restituire il record intero: scegli i campi o converti gli id in stringa. |
| 429 da Freshdesk | Limite di richieste dell'account | Aspetta un minuto e ricarica; riduci `NOTES_SCAN_DAYS`. |
| Popup "Chiave API non più valida" | Chiave reimpostata su Freshdesk | Inserisci la nuova chiave dal popup. |
| `Module not found` solo dopo il deploy | Maiuscole diverse tra `import` e nome del file | Usa nell'`import` lo stesso nome del file, maiuscole comprese. |
| Errore "uncached data during prerendering" | Lettura di cookie, Redis o database fuori da `<Suspense>` | Sposta la lettura in un componente `async` avvolto in `<Suspense>`. |

## Convenzioni per le nuove pagine

- `export default function` sincrona che avvolge in `<Suspense>` un componente `async` con la logica.
- Navbar fuori da `<main>`, così resta a tutta larghezza.
- Le pagine che leggono dati dell'utente vanno dentro `(protected)`.
- Il percorso nell'`import` deve rispettare il nome reale del file.
