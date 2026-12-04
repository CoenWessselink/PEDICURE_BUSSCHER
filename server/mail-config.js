// A binding alone does not prove that the sender domain and account plan are ready.
// Set MAILER_READY only after checking those settings in the provider account.
export const nativeMailReady = env => env.MAILER_READY === 'true' && typeof env.MAILER?.fetch === 'function';
export const mailReady = env => nativeMailReady(env) || !!(env.RESEND_API_KEY && env.MAIL_FROM);
export const mailProvider = env => nativeMailReady(env) ? 'cloudflare' : mailReady(env) ? 'resend' : null;
