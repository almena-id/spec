---
title: "Reference use cases"
sidebar:
  order: 6
---

Cases that illustrate what Almena aims to make possible. They are **representative examples** of families of cases the platform must cover, not a closed list. They are not normative: they serve to check that the specifications allow these scenarios and to make design decisions.

Almena aims to be **demanding and groundbreaking** in functional and technical terms. These cases deliberately go beyond what identity platforms do today.

---

## UC-01. Charge authorization without sharing the bank account

### Idea

A bank is the **provider** of a piece of data: a person's bank account. The person is the **owner** of that data and decides with which entity to use it. But they do not share the data itself: they share an **authorization token** that allows that entity to make charges without ever knowing the account.

### Participants

| Participant | Role |
|---|---|
| Person | Holder. Owner of the account and the one who authorizes. |
| Bank | Issuer. Provider of the data and issuer of the token. |
| Merchant (or any creditor entity) | Recipient of the token. Uses it to collect payment. |

### Flow

1. The person has a pairwise relationship with the bank and another with the merchant.
2. The merchant asks the person for a means of payment.
3. The person, from their wallet, asks the bank for an authorization token **for that specific merchant**.
4. The bank generates the token with the person's authorization and delivers it to the person, who passes it on to the merchant (see [protocols](../protocols/index.md)).
5. The merchant receives the token. It does not contain the account.
6. When the merchant wants to collect, it presents the token to the bank. The bank checks that the token is valid, that it is presented by the entity it is bound to and that the authorization is still in force, and makes the charge.

### Token properties

- **Personal and non-transferable.** Only the entity it is intended for can use it. If someone else presents it, the bank rejects it.
- **Does not reveal the data.** The merchant never learns the account.
- **Revocable** at any time by the person and by the bank, with a record on the network.
- **Renewal**: the merchant requests it from the bank while the person's permission remains in force; each renewal is recorded.
- **Traceable.** Its issuance, each use and its revocation are recorded on the network, without personal data.

### What it adds compared with today

It is an example of exposure level 3 (see [vision, 2.8](vision.md) and principle F4): the merchant gets what it needs, being able to collect payment, without receiving the data. A regulatory procedure could still require a certificate of ownership (level 1), which Almena also supports.

Today the merchant stores each customer's IBAN. If it suffers a breach, everyone's accounts are exposed. With Almena, a breach at the merchant only exposes tokens that nobody else can use.

### Implications for the specification

- **Credential vs. token.** The token is not a classic verifiable credential (it does not describe the holder, but grants a permission). It is modelled as a special type of credential whose holder is the merchant.
- **Binding to the recipient entity.** The token must be bound to the merchant's public DID, and the bank must be able to check that whoever presents it controls that DID.
- **Renewal.** The merchant initiates it, each renewal generates a record (`token.issued`) and it stops when the permission is revoked.
- **Anonymity.** The token only carries a random reference that is different in each token; the merchant does not know the person's pairwise identifier with the bank, and the bank only knows which merchant it authorizes ([protocols](../protocols/index.md)).

### Scope

It is fully in v2026-12-beta, including the relationship between entities (merchant and bank) that the redemption in step 6 requires.

---

## UC-02. Proving legal age without giving the date of birth

### Idea

A person needs to prove to an entity that they are **of legal age**. The entity only needs to know that: not the date of birth, nor the name, nor any other data from the identity document.

### Participants

| Participant | Role |
|---|---|
| Person | Holder. |
| Issuing entity (for example, a public administration) | Issuer of an identity credential that includes the date of birth. |
| Verifying entity (for example, an online shop or an age-restricted service) | Verifier. |

### Flow

1. The person has in their wallet an identity credential issued by the issuing entity, with their date of birth.
2. The verifying entity requests, within its pairwise relationship with the person, proof that they are of legal age.
3. The wallet responds with the **predicate** ("of legal age") without revealing the date. The issuer includes in the credential boolean claims such as `age_over_18`, and the wallet reveals only that claim through selective disclosure (SD-JWT).
4. The verifying entity checks the proof: that the predicate holds, that the source credential was issued by an issuer it trusts, that it is not revoked and that it belongs to whoever presents it.
5. The operation is recorded on the network without personal data.

### What it adds compared with today

Today a photo of the identity document or the date of birth is requested, and the verifier stores it. With Almena, the verifier only obtains a verifiable "yes". It is exposure level 3 (see [vision, 2.8](vision.md) and principle F4).

### Implications for the specification

- **Predicates.** The presentation exchange must be able to request and answer predicates, not just attributes. Decided: the **issuer precomputes the predicates** as boolean claims (`age_over_16`, `age_over_18`, `age_over_21`…) and the wallet reveals only the one needed. Advantage: it works with P-256 and SD-JWT. Drawback: only the predicates the issuer has included can be proven.
- **Unlinkability.** If the wallet always presents the same credential, verifiers could correlate presentations by the signature. Decided: the issuer issues **batches of single-use credentials**, and the wallet uses a different one in each presentation.
- **Time.** A claim such as `age_over_18` can become true over time (it never stops being true). The credential should have an expiry (decided by the issuer) so that it is reissued with updated predicates.
- **Variable threshold.** The age of majority is not the same in every country. The request must state the threshold, and the issuer must issue the relevant thresholds.
- **Holder binding.** The proof must show that the credential belongs to whoever presents it, without revealing their identifier with the issuer.

### Scope

It is in v2026-12-beta.
