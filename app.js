const input = document.querySelector("#samlInput");
const decodeButton = document.querySelector("#decodeButton");
const exportButton = document.querySelector("#exportButton");
const statusMessage = document.querySelector("#statusMessage");
const summaryList = document.querySelector("#summaryList");
const warningsList = document.querySelector("#warningsList");
const attributesTable = document.querySelector("#attributesTable");
const xmlOutput = document.querySelector("#xmlOutput");

const summaryFields = [
  "Issuer",
  "NameID",
  "Audience",
  "ACS URL",
  "NotBefore",
  "NotOnOrAfter",
  "AuthnContextClassRef",
  "SessionIndex",
];

let latestReport = null;

function cleanInput(rawInput) {
  let value = rawInput.trim();

  if (!value) {
    throw new Error("Paste a SAML Response before decoding.");
  }

  const responseIndex = value.indexOf("SAMLResponse=");
  if (responseIndex !== -1) {
    const query = value.slice(responseIndex);
    const params = new URLSearchParams(query);
    value = params.get("SAMLResponse") || value;
  }

  try {
    return decodeURIComponent(value.replace(/\s/g, ""));
  } catch {
    return value.replace(/\s/g, "");
  }
}

function decodeBase64(value) {
  try {
    const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), "=");
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
    return new TextDecoder("utf-8").decode(bytes);
  } catch {
    throw new Error("Invalid Base64 SAML Response.");
  }
}

function parseXml(xmlString) {
  const parser = new DOMParser();
  const xml = parser.parseFromString(xmlString, "text/xml");

  if (xml.querySelector("parsererror")) {
    throw new Error(getXmlParseErrorMessage(xmlString));
  }

  return xml;
}

function getXmlParseErrorMessage(xmlString) {
  const trimmed = xmlString.trim();

  if (!trimmed.endsWith(">")) {
    return "Base64 decoded successfully, but the XML appears incomplete. The response ends before a tag is closed.";
  }

  return "Base64 decoded successfully, but the decoded content is not valid XML.";
}

function getText(xml, tagName) {
  const nodes = xml.getElementsByTagNameNS("*", tagName);
  return nodes.length ? nodes[0].textContent.trim() : "";
}

function getFirstAttribute(xml, tagName, attributeName) {
  const nodes = xml.getElementsByTagNameNS("*", tagName);
  return nodes.length ? nodes[0].getAttribute(attributeName) || "" : "";
}

function getAcsUrl(xml) {
  const subjectConfirmationData = xml.getElementsByTagNameNS("*", "SubjectConfirmationData");

  for (const node of subjectConfirmationData) {
    const recipient = node.getAttribute("Recipient");
    if (recipient) {
      return recipient;
    }
  }

  return getFirstAttribute(xml, "Response", "Destination");
}

function extractAttributes(xml) {
  const attributes = [];
  const attrNodes = xml.getElementsByTagNameNS("*", "Attribute");

  for (const attr of attrNodes) {
    const name = attr.getAttribute("Name") || attr.getAttribute("FriendlyName") || "(unnamed attribute)";
    const values = Array.from(attr.getElementsByTagNameNS("*", "AttributeValue"))
      .map(value => value.textContent.trim())
      .filter(Boolean);

    attributes.push({
      name,
      values: values.length ? values : [""],
    });
  }

  return attributes;
}

function extractSummary(xml) {
  const conditions = xml.getElementsByTagNameNS("*", "Conditions")[0];
  const authnStatement = xml.getElementsByTagNameNS("*", "AuthnStatement")[0];

  return {
    Issuer: getText(xml, "Issuer"),
    NameID: getText(xml, "NameID"),
    Audience: getText(xml, "Audience"),
    "ACS URL": getAcsUrl(xml),
    NotBefore: conditions?.getAttribute("NotBefore") || "",
    NotOnOrAfter: conditions?.getAttribute("NotOnOrAfter") || "",
    AuthnContextClassRef: getText(xml, "AuthnContextClassRef"),
    SessionIndex: authnStatement?.getAttribute("SessionIndex") || "",
  };
}

function isEncrypted(xml) {
  return xml.getElementsByTagNameNS("*", "EncryptedAssertion").length > 0;
}

function checkTimeWarnings(notBefore, notOnOrAfter) {
  const warnings = [];
  const now = new Date();

  if (notBefore) {
    const notBeforeDate = new Date(notBefore);
    if (!Number.isNaN(notBeforeDate.valueOf()) && now < notBeforeDate) {
      warnings.push("Assertion is not yet valid.");
    }
  }

  if (notOnOrAfter) {
    const notOnOrAfterDate = new Date(notOnOrAfter);
    if (!Number.isNaN(notOnOrAfterDate.valueOf()) && now >= notOnOrAfterDate) {
      warnings.push("Assertion is expired.");
    }
  }

  return warnings;
}

function buildWarnings(summary, attributes, encrypted) {
  const warnings = [];

  if (encrypted) {
    warnings.push("Assertion is encrypted and cannot be read.");
  }

  warnings.push(...checkTimeWarnings(summary.NotBefore, summary.NotOnOrAfter));

  if (!summary.NameID) {
    warnings.push("NameID is missing.");
  }

  if (!summary.Audience) {
    warnings.push("Audience is missing.");
  }

  if (!attributes.length) {
    warnings.push("No attributes were found.");
  }

  if (!summary["ACS URL"]) {
    warnings.push("ACS URL / Recipient is missing.");
  }

  return warnings;
}

function prettyPrintXml(xmlString) {
  const parser = new DOMParser();
  const xml = parser.parseFromString(xmlString, "text/xml");
  const serializer = new XMLSerializer();
  const raw = serializer.serializeToString(xml);
  const formatted = raw.replace(/(>)(<)(\/*)/g, "$1\n$2$3");
  let indent = 0;

  return formatted
    .split("\n")
    .map(line => {
      const trimmed = line.trim();

      if (trimmed.match(/^<\/\w/)) {
        indent = Math.max(indent - 1, 0);
      }

      const output = `${"  ".repeat(indent)}${trimmed}`;

      if (trimmed.match(/^<[^!?/][^>]*[^/]>/) && !trimmed.match(/^<[^>]+>.*<\/[^>]+>$/)) {
        indent += 1;
      }

      return output;
    })
    .join("\n");
}

function renderSummary(summary) {
  summaryList.replaceChildren();

  for (const field of summaryFields) {
    const term = document.createElement("dt");
    const definition = document.createElement("dd");
    term.textContent = field;
    definition.textContent = summary[field] || "Not found";
    summaryList.append(term, definition);
  }
}

function renderWarnings(warnings) {
  warningsList.replaceChildren();

  if (!warnings.length) {
    const item = document.createElement("li");
    item.className = "empty-state";
    item.textContent = "No warnings found.";
    warningsList.append(item);
    return;
  }

  for (const warning of warnings) {
    const item = document.createElement("li");
    item.textContent = warning;
    warningsList.append(item);
  }
}

function renderAttributes(attributes) {
  attributesTable.replaceChildren();

  if (!attributes.length) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.className = "empty-state";
    cell.colSpan = 2;
    cell.textContent = "No attributes found.";
    row.append(cell);
    attributesTable.append(row);
    return;
  }

  for (const attribute of attributes) {
    const row = document.createElement("tr");
    const nameCell = document.createElement("td");
    const valueCell = document.createElement("td");

    nameCell.textContent = attribute.name;
    valueCell.textContent = attribute.values.join(", ");
    row.append(nameCell, valueCell);
    attributesTable.append(row);
  }
}

function buildMarkdownReport(report) {
  const attributeRows = report.attributes.length
    ? report.attributes.flatMap(attribute =>
        attribute.values.map(value => `| ${escapeMarkdownTable(attribute.name)} | ${escapeMarkdownTable(value)} |`)
      )
    : ["| No attributes found | |"];
  const warningRows = report.warnings.length ? report.warnings.map(warning => `- ${warning}`) : ["- No warnings found."];

  return `# SAML Debug Report

## Summary
- Issuer: ${report.summary.Issuer}
- NameID: ${report.summary.NameID}
- Audience: ${report.summary.Audience}
- ACS URL: ${report.summary["ACS URL"]}
- NotBefore: ${report.summary.NotBefore}
- NotOnOrAfter: ${report.summary.NotOnOrAfter}
- AuthnContextClassRef: ${report.summary.AuthnContextClassRef}
- SessionIndex: ${report.summary.SessionIndex}

## Attributes
| Attribute | Value |
|---|---|
${attributeRows.join("\n")}

## Warnings
${warningRows.join("\n")}
`;
}

function escapeMarkdownTable(value) {
  return String(value || "").replace(/\|/g, "\\|").replace(/\n/g, "<br>");
}

function downloadMarkdown(markdown) {
  const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "saml-debug-report.md";
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function setStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.classList.toggle("error", isError);
}

function decodeSamlResponse() {
  let decoded = "";

  try {
    const cleaned = cleanInput(input.value);
    decoded = decodeBase64(cleaned);
    const xml = parseXml(decoded);
    const summary = extractSummary(xml);
    const attributes = extractAttributes(xml);
    const encrypted = isEncrypted(xml);
    const warnings = buildWarnings(summary, attributes, encrypted);
    const formattedXml = prettyPrintXml(decoded);

    latestReport = {
      summary,
      attributes,
      warnings,
      xml: formattedXml,
    };

    renderSummary(summary);
    renderWarnings(warnings);
    renderAttributes(attributes);
    xmlOutput.textContent = formattedXml;
    exportButton.disabled = false;
    setStatus("Decoded successfully.");
  } catch (error) {
    latestReport = null;
    exportButton.disabled = true;
    if (decoded) {
      xmlOutput.textContent = decoded;
    }
    setStatus(error.message, true);
  }
}

decodeButton.addEventListener("click", decodeSamlResponse);

exportButton.addEventListener("click", () => {
  if (!latestReport) {
    return;
  }

  downloadMarkdown(buildMarkdownReport(latestReport));
});

renderSummary(Object.fromEntries(summaryFields.map(field => [field, ""])));
renderWarnings([]);
renderAttributes([]);
