import { z } from 'zod';

/**
 * Disable Zod v4 JIT code generation (`new Function`) so strict CSP without
 * `'unsafe-eval'` never records a securitypolicyviolation during schema parsing.
 */
z.config({ jitless: true });
