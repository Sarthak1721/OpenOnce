# Code0 activity log

## 1. Reviewing the data model

- **Date and time:** 22 December 2026, around 12:05 PM
- **Tool:** Code0 (CodeZero) in VS Code, with Claude as the AI provider

**What I asked**

I gave Code0 my planned fields for the `secrets` collection and asked it to
find problems without writing any code. I asked three things: what happens if
two people open the same link together, whether any field is missing or not
needed, and what can go wrong if I rely only on MongoDB's automatic deletion.

**What it suggested**

- Read and erase the secret in one database step, so only one person can get it.
- Open the secret only when the user clicks a button, because chat apps load
  links to show previews.
- Check the expiry time in code too, because MongoDB may delete a record late.
- Add `createdAt`, `cancelledAt`, a version field and a second deletion date.

**What I accepted**

- One database step for opening a secret. This is the main rule of the app.
- A Reveal button, so a link preview cannot use up the secret.
- An expiry check in code as well as automatic deletion.
- The `createdAt` field, so the sender can see when the secret was made.

**What I rejected**

- Version field: not needed now. If I change the format later, a secret
  without a version can be treated as version 1.
- `cancelledAt`: no page in the app would show it.
- Second deletion date: it adds complexity. The trade-off is that an expired
  link looks the same as a link that never existed.

**What I checked myself**

- MongoDB TTL documentation: the clean-up runs every 60 seconds in a
  background process, so an expired secret can stay for a short time. That is
  why the app also checks the expiry time in code.
  
- MDN page on URL fragments: the browser does not send the part after `#` to
  the server. The key can go there and the server will never see it.

**Outcome**

I added `createdAt` to `Secret.js`. The other accepted points will be built in
the next steps. Two limits will go in the README: a secret can be lost if the
network drops while it is being opened, and deleted data may still exist in
database backups.

## 2. Writing the API tests

- **Date and time:** 22 December 2026, around 3:50 PM to 4:20 PM
- **Tool:** Code0 in Normal mode, with Claude as the AI provider

**What I asked**

I asked Code0 to write automated tests for the whole API in one file, covering
eight rules. The most important one is that a secret opens only once, even when
20 people try at the same moment. I asked to see its plan before it wrote
anything.

**What it found before writing code**

- I had installed `supertest` in the main folder instead of `server/`. The
  tests would have failed for anyone who cloned the project.
- `npm test` was not set up in `server/package.json`.

**What I accepted**

- Both setup fixes. I reinstalled `supertest` in the right folder.
- Checking the token hash with Node's own `crypto` module. Using the app's own
  hash function would only test the code against itself.
- A separate test database, so the tests can never touch real data.

**What I asked it to improve**

Code0 pointed out that no test covered checking or cancelling an expired
secret. I asked it to add both checks.

**What I checked myself**

- I ran the tests: 17 passed.
- The rule `status: 'waiting'` was removed from the open step on purpose. Three
  tests failed, and all 20 requests were accepted instead of one. This shows
  that the tests catch the mistake they are meant to catch.
- With the rule back in place, all 17 passed again.

**Outcome**

The tests are in `server/tests/secrets.test.js` and run with `npm test`. Two
limits remain. The test with 20 requests cannot force an exact timing, so the
real guarantee comes from MongoDB's single-step update. The expired-secret test
could also fail very rarely, if MongoDB deletes the record while it is running.
