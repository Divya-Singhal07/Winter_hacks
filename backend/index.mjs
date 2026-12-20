import { randomUUID } from "node:crypto";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand, QueryCommand } from "@aws-sdk/lib-dynamodb";
import Filter from "bad-words";

const TABLE_NAME = process.env.TABLE_NAME;
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || "";
const MAX_LETTERS_RETURNED = 100;
const MAX_BODY_BYTES = 4096;

const db = DynamoDBDocumentClient.from(new DynamoDBClient({}), {
  marshallOptions: { removeUndefinedValues: true },
});
const profanityFilter = new Filter();

function response(statusCode, payload, origin = "") {
  const headers = {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
    "access-control-allow-methods": "GET,POST,OPTIONS",
    "access-control-allow-headers": "content-type",
    "vary": "Origin",
  };

  // CORS is a browser control, not authentication. Keep it restricted to the
  // deployed frontend origin; direct non-browser requests remain possible.
  if (origin && origin === ALLOWED_ORIGIN) {
    headers["access-control-allow-origin"] = ALLOWED_ORIGIN;
  }

  return {
    statusCode,
    headers,
    body: payload === null ? "" : JSON.stringify(payload),
  };
}

function cleanText(value) {
  return value
    .normalize("NFC")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();
}

function getMethod(event) {
  return event.requestContext?.http?.method
    || event.httpMethod
    || event.requestContext?.httpMethod
    || "";
}

function getPath(event) {
  return event.rawPath || event.path || "";
}

function getOrigin(event) {
  const headers = event.headers || {};
  return headers.origin || headers.Origin || "";
}

function parseBody(event) {
  if (!event.body) return {};
  const raw = event.isBase64Encoded
    ? Buffer.from(event.body, "base64").toString("utf8")
    : event.body;

  if (Buffer.byteLength(raw, "utf8") > MAX_BODY_BYTES) {
    throw new Error("Your letter is too long.");
  }
  return JSON.parse(raw);
}

function validateLetter(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { error: "Please write a valid letter." };
  }

  // Deliberately accept only these two fields. No sender identity is stored.
  const subject = typeof input.subject === "string" ? cleanText(input.subject) : "";
  const message = typeof input.message === "string" ? cleanText(input.message) : "";

  if (!subject || subject.length > 40) {
    return { error: "Your subject must be between 1 and 40 characters." };
  }
  if (!message || message.length > 200) {
    return { error: "Your letter must be between 1 and 200 characters." };
  }

  const wordCount = message.split(/\s+/u).filter(Boolean).length;
  if (wordCount > 20) {
    return { error: "Please keep your letter to 20 words or fewer." };
  }

  if (profanityFilter.isProfane(`${subject} ${message}`)) {
    return { error: "Please keep the Post Office kind and family-friendly." };
  }

  return { subject, message };
}

export const handler = async (event) => {
  const origin = getOrigin(event);
  const method = getMethod(event);
  const path = getPath(event);

  if (method === "OPTIONS") {
    return response(204, null, origin);
  }

  if (!TABLE_NAME) {
    console.error("Missing TABLE_NAME environment variable.");
    return response(500, { error: "The Post Office is temporarily unavailable." }, origin);
  }

  if (path !== "/letters" && !path.endsWith("/letters")) {
    return response(404, { error: "Not found." }, origin);
  }

  if (method === "GET") {
    try {
      const result = await db.send(new QueryCommand({
        TableName: TABLE_NAME,
        KeyConditionExpression: "PK = :pk AND begins_with(SK, :prefix)",
        ExpressionAttributeValues: {
          ":pk": "PUBLIC",
          ":prefix": "LETTER#",
        },
        ScanIndexForward: false,
        Limit: MAX_LETTERS_RETURNED,
        ProjectionExpression: "#id, #subject, #message, #createdAt",
        ExpressionAttributeNames: {
          "#id": "id",
          "#subject": "subject",
          "#message": "message",
          "#createdAt": "createdAt",
        },
      }));

      const letters = (result.Items || []).map(({ id, subject, message, createdAt }) => ({
        id, subject, message, createdAt,
      }));

      return response(200, { letters }, origin);
    } catch (error) {
      console.error("GET /letters failed:", error?.name || "UnknownError");
      return response(500, { error: "Could not open the post box. Please try again." }, origin);
    }
  }

  if (method === "POST") {
    let input;
    try {
      input = parseBody(event);
    } catch {
      return response(400, { error: "Please send a valid letter." }, origin);
    }

    const validated = validateLetter(input);
    if (validated.error) {
      return response(400, { error: validated.error }, origin);
    }

    const createdAt = new Date().toISOString();
    const id = randomUUID();

    try {
      await db.send(new PutCommand({
        TableName: TABLE_NAME,
        Item: {
          PK: "PUBLIC",
          SK: `LETTER#${createdAt}#${id}`,
          id,
          subject: validated.subject,
          message: validated.message,
          createdAt,
        },
        ConditionExpression: "attribute_not_exists(PK) AND attribute_not_exists(SK)",
      }));

      return response(201, { ok: true, id, createdAt }, origin);
    } catch (error) {
      console.error("POST /letters failed:", error?.name || "UnknownError");
      return response(500, { error: "Your letter could not be posted. Please try again." }, origin);
    }
  }

  return response(405, { error: "Method not allowed." }, origin);
};
