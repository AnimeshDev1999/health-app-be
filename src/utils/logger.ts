type LogArgs = unknown[];

const isProd = process.env.NODE_ENV === 'production';
const isTest = process.env.NODE_ENV === 'test';

function withTag(level: string, args: LogArgs): LogArgs {
  return [`[${level}]`, ...args];
}

/** Minimal logger. Real logs always surface; dev/info logs are silenced in tests. */
export const logger = {
  info: (...args: LogArgs): void => {
    if (!isTest) console.log(...withTag('info', args));
  },
  warn: (...args: LogArgs): void => {
    if (!isTest) console.warn(...withTag('warn', args));
  },
  error: (...args: LogArgs): void => {
    console.error(...withTag('error', args));
  },
};

export { isProd };
