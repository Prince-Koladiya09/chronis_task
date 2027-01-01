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
