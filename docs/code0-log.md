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
  ([screenshot](screenshots/code0-tests-broken-on-purpose.png))
- With the rule back in place, all 17 passed again.

**Outcome**

The tests are in `server/tests/secrets.test.js` and run with `npm test`. Two
limits remain. The test with 20 requests cannot force an exact timing, so the
real guarantee comes from MongoDB's single-step update. The expired-secret test
could also fail very rarely, if MongoDB deletes the record while it is running.

## 3. Reviewing the encryption for security problems

- **Date and time:** 22 December 2026, around 5:05 PM
- **Tool:** Code0 in Normal mode, with Claude as the AI provider

**What I asked**

I asked Code0 to act as a security reviewer for the encryption file and the
pages that use it. I asked for the severity, the exact line and a way to check
each finding, and told it not to change any code.

**What it found**

It found no serious problems. The key, the random values and the encoding are
used correctly, and the key never reaches the server. It listed seven smaller
points, and these mattered most:

1. The full link, including the key, stays in the browser history. Until the
   secret is opened, someone with access to that history could open it.
2. The sender's private token was part of the web address, so a hosting
   provider's access log would record it.
3. Someone who has only the id, without the key, can use up a secret, although
   they cannot read it.

**What I accepted**

- Point 2. The token now sits after the `#` in the private link, and the app
  sends it in a request header. API replies are also marked `no-store`, so
  browsers and proxies do not keep copies.

**What I rejected**

- The suggested fix for point 1. Code0 said to remove the key from the address
  after the page loads. When this was tried in Chrome, the key left the address
  bar but the full link was still in the history. The change would also have
  broken page refresh, so it was not kept.

**What I left as a known limit**

- Points 1 and 3 come from putting everything the receiver needs in one link.
  They are listed in the README. An extra passphrase would reduce both risks.

**What I checked myself**

- I opened a share link in Edge without revealing the secret, pressed Ctrl+H and
  found the page in the history.
- I revealed the secret and refreshed the page. It said the secret was already
  opened.
- I ran the API tests after the change: 17 passed.


**Outcome**

One finding is fixed, one suggested fix is rejected after testing, and the
remaining risks are documented. This showed me that an AI review can be right
about a problem and still be wrong about the solution.

## 4. Building a size hint for the secret box

- **Date and time:** 22 December 2026, around 5:55 PM to 6:05 PM
- **Tool:** Code0 in Normal mode, with Claude as the AI provider

**What I asked**

People only learned that a secret was too long after they clicked Create link. I
asked Code0 to build a small React component that shows how much space is left.
I gave it rules: count bytes instead of letters, do not copy the existing size
logic, do not make screen readers announce every key press, and change only
three files. I asked for a plan first.

**What it planned**

- A display-only component, `SizeHint.jsx`. The 10 KB limit stays in one place,
  in `CreatePage.jsx`.
- Rounding that never shows more space than there really is.
- No announcement while typing. The existing error is still read out on submit.

**What I accepted**

- The whole plan, including two choices it asked me about: the page moves down
  one line when the hint appears, and the box gets a red border only after a
  failed submit.

**What I checked myself**

I pasted four texts into the box:

| Text | Result |
| --- | --- |
| 8,000 letters | No hint, because it is under 80% of the limit |
| 9,000 letters | 1.2 KB left of 10 KB |
| 10,240 letters, exactly 10 KB | Less than 0.1 KB left of 10 KB |
| 3,500 Hindi letters | 0.3 KB over the 10 KB limit, in red ([screenshot](screenshots/code0-size-hint.png)) |

The last one mattered most. It has the fewest letters, but each one takes 3
bytes. If the hint counted letters, it would have shown nothing.


**Outcome**

The hint works, and lint, build and the encryption tests still pass. The code is
in `client/src/components/SizeHint.jsx`.

## 5. Reviewing the finished project

- **Date and time:** 22 December 2026, around 7:55 PM. The fixes were made just
  after midnight.
- **Tool:** Code0 in Normal mode, with Claude as the AI provider

**What I asked**

I asked Code0 to review the whole project, including the tests and the README,
without changing any files. For each problem I wanted the exact place, a way to
see it happen and the smallest fix.

**What it found**

It found nine problems and a few points of style. These mattered most:

1. Browsers turn off their encryption tools on pages without HTTPS. On such a
   page, clicking Reveal erased the secret on the server first, and only then
   failed to unlock it.
2. The tests checked too little. All 17 still passed after the code was changed
   to always say "waiting", or to show the private details of a server error.
3. A slow reply to "Check again" could arrive after a cancel and change the page
   back to "Not opened yet".

**What I accepted**

- Fixes for eight of the nine problems. For example, the page now checks for a
  secure connection before it opens a secret, and it ignores old replies.
- Five new tests, and extra checks in two old ones.

**What I rejected**

- Removing the red message that appears when a cancel comes too late. Code0 said
  it contradicts the heading "Your secret was opened". I kept it, because it
  tells the sender why Cancel did not work.
- Three points that Code0 itself called taste, such as the same copy code in two
  places. They do not change how the app works.

**What I checked myself**

- I tried the first problem myself. I opened a secret link at my laptop's network
  address, which has no HTTPS, and clicked Reveal. The page said the secret had
  not been opened ([screenshot](screenshots/code0-not-secure.png)). The same link
  still worked at `localhost`.
- I ran the API tests with a real MongoDB after the changes: 22 passed.
- I had already run into one of these problems. When I started the server twice,
  it crashed with a long error, because port 4000 was busy.

**Outcome**

Eight problems are fixed, and there are now 22 API tests instead of 17. The first
problem mattered most, because an erased secret cannot be brought back. It taught
me to do every check that can fail before the step that cannot be undone.
