import { randomUUID } from "node:crypto";
import request from "supertest";
import { createApp } from "../../apps/api/app";
export function fixture() {
  let time = "2026-12-01T00:00:00Z";
  const api = request(createApp({ now: () => new Date(time) }));
  const post = (path: string, token: string, body: object = {}) =>
    api
      .post("/api/" + path)
      .set("Authorization", "Bearer " + token)
      .send(body);
  const get = (path: string, token: string) =>
    api.get("/api/" + path).set("Authorization", "Bearer " + token);
  const signup = async () => {
    const input = { email: randomUUID() + "@example.test", password: "example-password" };
    const { body } = await api.post("/api/auth/signup").send(input).expect(200);
    return { ...input, token: body.token as string };
  };
  return {
    api,
    post,
    get,
    signup,
    set: (value: string) => {
      time = value;
    },
  };
}
export function row(day: number, text = "Practice German.", eventId = "event-" + day) {
  return {
    eventId,
    sequence: day + 1,
    text,
    capturedAt: new Date(Date.UTC(2027, 0, day)).toISOString(),
  };
}
export async function setup() {
  const f = fixture();
  f.set(row(1).capturedAt);
  const user = await f.signup();
  const { body } = await f.post("devices", user.token, { name: "clip" }).expect(201);
  const secret = body.secret as string;
  await f.post("device/switch", secret, { revision: 1, on: true }).expect(200);
  f.set(row(6).capturedAt);
  const login = await f.api
    .post("/api/auth/login")
    .send({ email: user.email, password: user.password })
    .expect(200);
  return {
    f,
    secret,
    token: login.body.token as string,
    send: (events: object[]) => f.post("device/events", secret, { events }),
  };
}
