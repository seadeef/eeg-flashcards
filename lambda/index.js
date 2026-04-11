import { S3Client, GetObjectCommand, PutObjectCommand, HeadObjectCommand } from "@aws-sdk/client-s3";

const s3 = new S3Client();
const BUCKET = "crux-answers";

export async function handler(event) {
  const method = event.requestContext?.http?.method || event.httpMethod;
  const rawPath = event.rawPath || event.path;
  // Strip any prefix (e.g. /crux-datastore) to get the action
  const path = "/" + rawPath.split("/").pop();

  try {
    if (method === "GET" && path === "/progress") return await getProgress(event);
    if (method === "POST" && path === "/start") return await startSession(event);
    if (method === "POST" && path === "/answer") return await recordAnswer(event);
    if (method === "POST" && path === "/end") return await endSession(event);

    return respond(404, { error: "Not found" });
  } catch (err) {
    console.error(err);
    return respond(500, { error: "Internal server error" });
  }
}

async function startSession(event) {
  const { participant_id, n_cards } = JSON.parse(event.body);

  if (!participant_id || !n_cards) {
    return respond(400, { error: "participant_id and n_cards are required" });
  }

  const key = `${participant_id}.json`;

  try {
    await s3.send(new HeadObjectCommand({ Bucket: BUCKET, Key: key }));
    return respond(409, { error: "Session already exists for this participant" });
  } catch (err) {
    if (err.name !== "NotFound") throw err;
  }

  const session = {
    participant_id,
    n_cards,
    start_time: new Date().toISOString(),
    end_time: null,
    answers: [],
  };

  await putSession(key, session);
  return respond(200, { status: "started", participant_id });
}

async function recordAnswer(event) {
  const { participant_id, pair_index, answer } = JSON.parse(event.body);

  if (!participant_id || pair_index == null || answer == null) {
    return respond(400, { error: "participant_id, pair_index, and answer are required" });
  }

  const session = await getSession(participant_id);
  if (!session) return respond(404, { error: "No session found for this participant" });
  if (session.end_time) return respond(400, { error: "Session already ended" });

  session.answers.push({
    card_index: session.answers.length,
    pair_index,
    answer,
    timestamp: new Date().toISOString(),
  });

  await putSession(`${participant_id}.json`, session);
  return respond(200, { status: "recorded", card_index: session.answers.length - 1 });
}

async function endSession(event) {
  const { participant_id } = JSON.parse(event.body);

  if (!participant_id) {
    return respond(400, { error: "participant_id is required" });
  }

  const session = await getSession(participant_id);
  if (!session) return respond(404, { error: "No session found for this participant" });
  if (session.end_time) return respond(400, { error: "Session already ended" });

  session.end_time = new Date().toISOString();

  await putSession(`${participant_id}.json`, session);
  return respond(200, { status: "ended", participant_id });
}

async function getProgress(event) {
  const participant_id = event.queryStringParameters?.participant_id;

  if (!participant_id) {
    return respond(400, { error: "participant_id is required" });
  }

  const session = await getSession(participant_id);

  if (!session) return respond(200, { status: "not_started" });
  if (session.end_time) return respond(200, { status: "ended", n_answers: session.answers.length, n_cards: session.n_cards });

  return respond(200, {
    status: "in_progress",
    current_card_index: session.answers.length,
    n_cards: session.n_cards,
  });
}

// --- helpers ---

async function getSession(participantId) {
  try {
    const res = await s3.send(new GetObjectCommand({ Bucket: BUCKET, Key: `${participantId}.json` }));
    return JSON.parse(await res.Body.transformToString());
  } catch (err) {
    if (err.name === "NoSuchKey") return null;
    throw err;
  }
}

async function putSession(key, session) {
  await s3.send(new PutObjectCommand({
    Bucket: BUCKET,
    Key: key,
    Body: JSON.stringify(session, null, 2),
    ContentType: "application/json",
  }));
}

function respond(statusCode, body) {
  return { statusCode, body: JSON.stringify(body) };
}
