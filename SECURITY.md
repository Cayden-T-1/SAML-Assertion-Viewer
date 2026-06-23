# 5. SAML-Assertion-Viewer — SECURITY.md

```markdown
# Security Policy

## Project Security Scope

This repository contains a browser-based tool for viewing, decoding, or inspecting SAML assertions.

SAML assertions can contain sensitive identity information. Users should avoid pasting production assertions, customer assertions, or personally identifiable information unless the tool is running in an approved local or controlled environment.

## Reporting a Security Issue

If you discover a security issue in this repository, do not open a public GitHub issue.

Report the issue privately to the repository owner or maintainer.

Please include:

- Repository name
- File or feature affected
- Description of the issue
- Steps to reproduce, if applicable
- Whether SAML assertions, identity claims, credentials, or user data may be exposed
- Recommended remediation, if known

## Sensitive Data That Must Not Be Committed

Do not commit:

- Real SAML assertions
- Customer SAML responses
- Production identity claims
- User attributes
- Email addresses from real users
- Session tokens
- Private keys or certificates
- Screenshots containing real assertion data
- Debug output containing production identity data

## Safe Testing

Use fake, sanitized, or lab-generated SAML assertions for testing and documentation.

If screenshots or sample data are needed, they should use clearly fake values such as:

- `user@example.com`
- `Test User`
- `example-tenant`
- `example-entity-id`
- `REDACTED`

## Browser and Data Handling

If this tool runs entirely in the browser, avoid adding features that send pasted assertions to external APIs or third-party services unless explicitly reviewed and documented.

Before adding new functionality, review:

- Whether assertion data leaves the browser
- Whether data is stored in local storage or session storage
- Whether parsed claims are logged
- Whether uploaded files are retained
- Whether third-party libraries process sensitive data

## If Sensitive Data Is Accidentally Committed

If a real SAML assertion, user attribute, certificate, private key, or sensitive debug file is committed:

1. Remove the sensitive file or content from the repository.
2. Review Git history for previous exposure.
3. Determine whether any real user or customer data was exposed.
4. Rotate affected keys or certificates if applicable.
5. Notify the project owner or maintainer.

## Secure Coding Expectations

Before committing changes:

- Do not include real SAML assertions.
- Do not include real customer identity data.
- Do not add remote data submission without review.
- Avoid logging sensitive assertion content.
- Use sanitized examples only.
- Document whether processing is local-only or network-connected.

## Supported Use

This repository is intended for local testing, training, debugging, and controlled SAML learning use unless otherwise stated.

Security-sensitive changes should be reviewed before being merged.