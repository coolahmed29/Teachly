/** pg-boss worker process. Run with `pnpm worker`. */
import "dotenv/config";
import { registerHandler, setDeadLetterLogger } from "@/lib/jobs";
import { handleEmailSend } from "@/lib/email";
import { captureDeadLetter, initWorkerSentry } from "@/lib/sentry-worker";
import { logger } from "@/lib/log";

initWorkerSentry();
setDeadLetterLogger(captureDeadLetter);

await registerHandler("email.send", (data) => handleEmailSend(data));
logger.info("worker ready");
