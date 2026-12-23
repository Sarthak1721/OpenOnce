# OpenOnce

[![Tests](https://github.com/Sarthak1721/OpenOnce/actions/workflows/tests.yml/badge.svg)](https://github.com/Sarthak1721/OpenOnce/actions/workflows/tests.yml)

Share a password, API key or short note through a link that opens **once** and then erases itself.

Passwords sent by chat or email stay in both people's message history. With OpenOnce, the message holds only a link. The first person to open it sees the secret, and after that the link is useless.

**Live demo:** <https://openonce-gray.vercel.app> (please try it with made-up text, not a real password)

![Demo: a password is typed, sealed in an envelope and opened once. The second visit shows an empty envelope.](docs/demo.gif)

Built with MongoDB, Express, React and Node.js for the Frigga Cloud Labs Software Developer Intern assessment.

## Screenshots

| 1. The sender writes a secret | 2. The receiver opens the link |
| --- | --- |
| ![A form on a letter inside an open envelope. A window in the envelope shows the locked text.](docs/screenshots/1-create.png) | ![A sealed envelope and a Reveal secret button](docs/screenshots/2-receive.png) |

| 3. The secret is shown once | 4. The sender can see it was opened |
| --- | --- |
| ![The secret on a letter that has come out of the envelope, with a Copy button](docs/screenshots/3-revealed.png) | ![An empty envelope and the time the secret was opened](docs/screenshots/4-status.png) |

## Features

- **Opens once.** Even if 20 people open the link at the same moment, only one gets the secret.
- **Encrypted in the browser.** The server stores only locked text and never receives the key.
- **Shows what the server sees.** A window in the envelope shows the locked text while you type.
- **Expires by itself** after an hour, a day or a week.
- **Private link for the sender** to see whether the secret was opened, or to cancel it.
- **Safe with chat apps.** Link previews cannot use up a secret, because opening it needs a button click.
- **Clear messages** for links that are used, cancelled, expired, incomplete or damaged.
- **No accounts, by design.** Someone receiving one password should not have to sign up.

## Technologies

| Part | Used |
| --- | --- |
| Database | MongoDB, Mongoose |
| Backend | Node.js, Express 5 |
| Frontend | React 19, React Router, Vite |
| Encryption | AES-GCM through the browser's Web Crypto API |
| Tests | Node's built-in test runner, Supertest, GitHub Actions |
| Hosting | Vercel, MongoDB Atlas |

## Architecture

```mermaid
sequenceDiagram
    actor S as Sender's browser
    participant A as Express API
    participant D as MongoDB
    actor R as Receiver's browser
    S->>S: Make a random key and lock the text
    S->>A: POST /api/secrets (locked text only)
    A->>D: Save with status "waiting"
    A-->>S: id and private token
    S->>R: Link by chat or email: /s/id#35;key
    R->>A: POST /api/secrets/id/open
    A->>D: Mark as opened and erase the text, in one step
    D-->>A: The locked text, one last time
    A-->>R: Locked text
    R->>R: Unlock it with the key from the link
```

Browsers do not send the part of a link after the `#` to the server. That is where the key goes, so a copy of the database would contain only locked text.

```
client/src/
  pages/         create, open and manage pages
  components/    the envelope, the page layout and the parts of the form
  api/client.js  every request to the API
  lib/           encryption, date formatting and links
server/src/
  routes/        match an address to a controller
  controllers/   read the request, send the reply
  services/      the rules: create, open once, cancel
  models/        the shape of a secret in MongoDB
  middleware/    turns every error into the same JSON shape
  config/        connects to MongoDB
  utils/         random tokens and the error class
```

### API

| Method and path | Purpose | Errors |
| --- | --- | --- |
| `GET /api/health` | Is the server connected to MongoDB? | 503 |
| `POST /api/secrets` | Store a locked secret | 400, 413 |
| `GET /api/secrets/:id` | Status and expiry, never the text | 404 |
| `POST /api/secrets/:id/open` | Return the locked text once and erase it | 404, 410 |
| `GET /api/manage` | Status for the sender | 404 |
| `DELETE /api/manage` | Cancel a secret that is still waiting | 404, 409 |

The two `manage` endpoints read the sender's token from an `Authorization: Bearer` header.

## Setup

You need [Node.js](https://nodejs.org) 22.22 or newer and [MongoDB](https://www.mongodb.com/try/download/community) running on your computer at its default port, 27017.

```bash
git clone https://github.com/Sarthak1721/OpenOnce.git
cd OpenOnce/server
npm install
cp .env.example .env
cd ../client
npm install
```

The default `.env` works with a local MongoDB. To use another database, change `MONGODB_URI`.

## Run

Use two terminals, both starting in the `OpenOnce` folder.

```bash
# Terminal 1: the API on http://localhost:4000
cd server
npm run dev
```

```bash
# Terminal 2: the app on http://localhost:5173
cd client
npm run dev
```

Open <http://localhost:5173>. If a page says the server is not responding, check terminal 1.

## Tests

```bash
cd server
npm test        # API tests, needs MongoDB, uses a separate openonce_test database

cd ../client
npm test        # encryption tests
```

The API tests cover every endpoint, invalid input, expired secrets, cancelling, and 20 people opening one secret at once. To check that the tests catch real mistakes, the open-once rule was removed on purpose: three tests failed, as they should.

GitHub also runs both sets of tests, the lint check and the build after every push. The steps are in [`tests.yml`](.github/workflows/tests.yml).

## Deployment

The live demo is one Vercel project with a MongoDB Atlas database. [`vercel.json`](vercel.json) does three things:

- Sends addresses that start with `/api` to Express, and everything else to React.
- Returns `index.html` for pages such as `/s/...`, because those pages exist only in React.
- Adds security headers. The main one lets the browser run only scripts that come from the app itself.

To deploy your own copy, import the repository on Vercel, keep the root directory as it is, and add `MONGODB_URI` as an environment variable.

## Design decisions

| Decision | Reason | Trade-off |
| --- | --- | --- |
| Open and erase in one `findOneAndUpdate` | Reading first and updating later would let two people through | If the reply is lost on the way, the secret is gone |
| Encrypt in the browser | A leaked database reveals nothing | A link that loses its key cannot be recovered |
| Store only a hash of the sender's token | A leaked database cannot be used to cancel secrets | A lost private link cannot be recovered |
| Check the expiry time in code as well as with a TTL index | MongoDB deletes expired records about once a minute, not instantly | The rule exists in two places |

## Known limitations

- Whoever opens the full link first gets the secret. If the receiver finds it already opened, the password should be changed.
- The full link stays in the browser history. Until the secret is opened, someone with access to that history could open it.
- Someone who has only the id can use up a secret, but cannot read it.
- If the connection drops right after Reveal, the secret is lost.
- Erased text may still exist in database backups, but only in its locked form.
- There is no limit on how many secrets one person can create.
- Secrets are text only, up to 10 KB, and encryption needs HTTPS or localhost.
- One test can fail very rarely, if MongoDB deletes an expired record while the test is running.

## AI development experience

I used **Code0** (CodeZero), Frigga's VS Code extension, for the tasks below. The [full log](docs/code0-log.md) has what I asked, accepted, rejected and checked each time.

| Task | How Code0 helped | What I decided or checked |
| --- | --- | --- |
| 1. Reviewing the data model | Explained how two people could open one link together, and why expiry must also be checked in code | Added `createdAt`. Rejected three extra fields the app does not need. |
| 2. Writing the API tests | Wrote the test file and found that a test package was installed in the wrong folder | Asked for the missing expired-secret checks, then broke the main rule on purpose to see the tests fail |
| 3. Reviewing security | Found that the sender's token could end up in access logs | Fixed that. Rejected its fix for browser history, because testing showed the link stayed in the history. |
| 4. Building the size hint | Planned and wrote the React component that shows how much space is left | Set the rules first, then tested it with Hindi text, where each letter takes 3 bytes |
| 5. Reviewing the finished project | Found nine problems, including a page that could erase a secret without showing it, and tests that missed wrong status messages | Fixed eight. Kept a message it wanted to remove, because it tells the sender why Cancel did not work. |

**Other AI help:** I also used Claude, outside Code0, to plan the project, design the pages, write and explain much of the code, set up the deployment and the automatic tests, and draft these documents. I ran and tested each step on my own machine.

## Possible improvements

- A limit on requests per person
- An optional passphrase, shared separately from the link
- Optional accounts, so senders can see all their secrets
- Small files such as PDFs
