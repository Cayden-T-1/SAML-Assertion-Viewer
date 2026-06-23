## Security Warning

Do not paste production SAML assertions, customer assertions, active SAML responses, or real identity provider output into hosted, public, or third-party versions of this tool.

SAML assertions may contain sensitive identity information, including names, email addresses, user IDs, groups, roles, attributes, session details, issuer information, audience values, and authentication context. A SAML response may also include signatures, certificates, or other security-relevant metadata.

Use this tool only with:

- Fake assertions
- Lab-generated SAML responses
- Sanitized examples
- Non-production identity provider output
- Test tenant data approved for debugging

If you need to inspect a production SAML assertion, use an approved internal process and a trusted local environment. Do not paste production assertions into public websites, shared demos, screenshots, issue reports, or hosted tools that have not been reviewed and approved.

If a production assertion is accidentally exposed, treat it as a security incident and notify the appropriate project owner or security contact.

# SAML Assertion Viewer

A lightweight browser tool for decoding and inspecting SAML responses. Paste a `SAMLResponse=...` value or raw Base64 SAML payload, then view the decoded XML, key assertion fields, attributes, and basic validation warnings.

## Features

- Decodes URL-encoded and Base64 SAML responses
- Pretty-prints the decoded XML
- Summarizes issuer, NameID, audience, ACS URL, validity window, authn context, and session index
- Lists assertion attributes and values
- Flags common issues such as expired assertions, missing fields, encrypted assertions, and absent attributes
- Exports a Markdown debug report

## Usage

Open `https://cayden-t-1.github.io/JWT-Decoder/

- `index.html` - App markup
- `styles.css` - App styling
- `app.js` - Decode, parse, render, warning, and export logic

## Privacy

All parsing happens locally in the browser. SAML assertions can contain sensitive identity data, so avoid pasting production responses into shared machines, screenshots, or issue trackers.
