import { createApp } from "./app";
import { tick } from "./worker";
async function work() {
  try {
    await tick(() => new Date());
  } catch {
    console.error("Worker cycle failed");
  } finally {
    setTimeout(work, 1000);
  }
}
createApp().listen(Number(process.env.PORT || 3000));
void work();
