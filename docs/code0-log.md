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

