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
