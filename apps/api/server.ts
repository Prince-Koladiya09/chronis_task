import { createApp } from "./app";
import { tick } from "./worker";
import { recover } from "./erase";
async function work() {
  try {
    await recover(new Date());
    await tick(() => new Date());
  } catch {
    console.error("Worker cycle failed");
  } finally {
    setTimeout(work, 1000);
  }
}
createApp().listen(Number(process.env.PORT || 3000));
void work();
