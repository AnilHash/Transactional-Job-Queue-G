import { JobHandler, JobRegistry } from "./types.js";

async function sendEmailHandler<JobHandler>(payload) {
  console.log(`[Email Service] Sending email to ${payload.email}...`);
  await new Promise((res) => setTimeout(res, 500));
}

async function webHookHandler<JobHandler>(payload) {
  console.log(`[Webhook Service] POSTing to ${payload.url}...`);
}

export const registry: JobRegistry = {
  send_welcome_email: sendEmailHandler,
  webhook_delivery: webHookHandler,
};
